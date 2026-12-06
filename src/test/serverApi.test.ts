import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/app';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('Taj Palace Express API', () => {
  it('returns service status from GET /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe('taj-mahal-palace-concierge');
  });

  it('rejects invalid check-out dates and creates priority holds on POST /api/inquiries', async () => {
    const badRes = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suiteId: 'tata',
        checkIn: '2026-12-20',
        checkOut: '2026-12-19',
        guests: 2,
      }),
    });
    expect(badRes.status).toBe(400);

    const okRes = await fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        suiteId: 'tata',
        checkIn: '2026-12-20',
        checkOut: '2026-12-23',
        guests: 2,
      }),
    });
    expect(okRes.status).toBe(201);
    const created = (await okRes.json()) as { referenceId: string; status: string };
    expect(created.referenceId).toMatch(/^TAJ-1903-\d{4}$/);
    expect(created.status).toBe('priority-hold');

    const listRes = await fetch(`${baseUrl}/api/inquiries`);
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { inquiries: Array<{ referenceId: string }> };
    expect(listBody.inquiries.some((i) => i.referenceId === created.referenceId)).toBe(true);
  });

  it('validates prompt length and returns Concierge reply with action from POST /api/concierge', async () => {
    const prevGroq = process.env.GROQ_API_KEY;
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const badRes = await fetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'a' }),
      });
      expect(badRes.status).toBe(400);

      const okRes = await fetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Tell me about the Grand Staircase dome' }),
      });
      expect(okRes.status).toBe(200);
      const body = (await okRes.json()) as {
        reply: string;
        source: string;
        action?: { type: string; target: number | string; label: string };
      };
      expect(body.reply.length).toBeGreaterThan(20);
      expect(body.source).toBe('curated-fallback');
      expect(body.action?.type).toBe('scroll');
    } finally {
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
      if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    }
  });

  it('calls Groq Chat Completions when GROQ_API_KEY is configured', async () => {
    const prevKey = process.env.GROQ_API_KEY;
    process.env.GROQ_API_KEY = 'gsk_test_mock_key';
    const originalFetch = globalThis.fetch;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('api.groq.com')) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    'The Tata Suite spans 5,000 square feet in the 1903 Palace Wing overlooking the Arabian Sea.',
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return originalFetch(input, init);
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const res = await originalFetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Tell me about the Tata Suite' }),
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as { source: string; reply: string };
      expect(body.source).toBe('groq');
      expect(body.reply).toContain('Tata Suite');
    } finally {
      vi.unstubAllGlobals();
      if (prevKey === undefined) {
        delete process.env.GROQ_API_KEY;
      } else {
        process.env.GROQ_API_KEY = prevKey;
      }
    }
  });

  it('rejects gibberish and out-of-scope questions with strict website guardrails', async () => {
    const gibRes = await fetch(`${baseUrl}/api/concierge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'asdfghjkl qwert' }),
    });
    expect(gibRes.status).toBe(200);
    const gibBody = (await gibRes.json()) as { source: string; reply: string; action?: unknown };
    expect(gibBody.source).toBe('guardrail');
    expect(gibBody.reply).toMatch(/couldn't understand/i);
    expect(gibBody.action).toBeUndefined();

    const oosRes = await fetch(`${baseUrl}/api/concierge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'tell me about shivaji maharaj' }),
    });
    expect(oosRes.status).toBe(200);
    const oosBody = (await oosRes.json()) as { source: string; reply: string; action?: unknown };
    expect(oosBody.source).toBe('guardrail');
    expect(oosBody.reply).toMatch(/don't know/i);
    expect(oosBody.action).toBeUndefined();
  });

  it('returns verified official hotel link and external action button when asked', async () => {
    const prevGroq = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const res = await fetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'give me the official link of taj mahal palace' }),
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        reply: string;
        action?: { type: string; target: string; label: string };
      };
      expect(body.reply).toContain('https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai');
      expect(body.action?.type).toBe('external');
      expect(body.action?.target).toBe(
        'https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai'
      );

      const projRes = await fetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'who built this project and what is the tech stack?' }),
      });
      expect(projRes.status).toBe(200);
      const projBody = (await projRes.json()) as { reply: string };
      expect(projBody.reply).toMatch(/Prithviraj/i);
      expect(projBody.reply).toMatch(/Three\.js/i);

      const repoRes = await fetch(`${baseUrl}/api/concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'give me the github repo link' }),
      });
      expect(repoRes.status).toBe(200);
      const repoBody = (await repoRes.json()) as {
        reply: string;
        action?: { type: string; target: string };
      };
      expect(repoBody.reply).toContain('https://github.com/Prithviraj-Dhavan/taj-palace-360-webgl');
      expect(repoBody.action?.type).toBe('external');
    } finally {
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
    }
  });
});

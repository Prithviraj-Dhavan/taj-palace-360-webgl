import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const InquirySchema = z
  .object({
    suiteId: z.string().min(1).max(60),
    checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-in date format'),
    checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-out date format'),
    guests: z.number().int().min(1).max(6),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: 'Check-out date must be after check-in date',
    path: ['checkOut'],
  });

const ConciergeRequestSchema = z.object({
  message: z.string().trim().min(2).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(800),
      })
    )
    .max(8)
    .optional(),
});

export interface InquiryRecord {
  referenceId: string;
  suiteId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  status: 'priority-hold';
  createdAt: string;
}

export const OFFICIAL_TAJ_URL =
  'https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai';
export const PROJECT_REPO_URL = 'https://github.com/Prithviraj-Dhavan/taj-palace-360-webgl';

export interface ConciergeAction {
  type: 'scroll' | 'modal' | 'external';
  target: number | 'room' | 'dining' | 'facilities' | 'booking' | string;
  label: string;
}

export interface ConciergeReply {
  reply: string;
  source: 'groq' | 'gemini' | 'curated-fallback' | 'guardrail';
  action?: ConciergeAction;
}

const OUT_OF_SCOPE_REPLY =
  "I don't know about that — I can only help with questions about The Taj Mahal Palace, Mumbai and this 360° WebGL project (its features, tech stack, suites, fine dining, grounds, and reservations).";

const GIBBERISH_REPLY =
  "I couldn't understand that. Please ask a clear question about The Taj Mahal Palace, Mumbai or this project.";

const TAJ_SYSTEM_PROMPT = `You are Taj AI Bot, the dedicated assistant EXCLUSIVELY for The Taj Mahal Palace, Mumbai website and this 360° web project.
STRICT RULES:
1. Only answer greetings (e.g. hi, hello) and questions directly about:
   A) The Taj Mahal Palace, Mumbai featured on this website:
      - Heritage & 360° Tour: Opened December 16, 1903, Jamsetji N. Tata, Indo-Saracenic architecture, terracotta dome, six-storey cantilevered Grand Staircase, bronze bust of Jamsetji N. Tata, Palace Wing, Taj Mahal Tower, Arabian Sea waterfront.
      - Suites & Rates: The Tata Suite (5,000 sq ft, ₹2,40,000/night), The Rajput Suite (1,900 sq ft, carved Jharokha balcony, ₹1,65,000/night), Luxury Grande Sea View Room (580 sq ft, ₹68,000/night), 24-hour Palace Butler service.
      - Fine Dining: Wasabi by Morimoto (Japanese), Golden Dragon (Sichuan & Cantonese), Masala Kraft (Contemporary Indian), Sea Lounge (colonial afternoon high tea), Shamiana & Aquarius (all-day & poolside dining).
      - Palace Grounds & Concierge: J Wellness Circle spa, Heritage Wing courtyard pool, Palace Art & Galleries, Apollo Waterfront Promenade, priority reservation holds, +91 22 6665 3366, official hotel site (${OFFICIAL_TAJ_URL}).
   B) This Web Application Project itself:
      - Creator: Built by Prithviraj Dhavan as a 3D & 360° interactive portfolio showcase (` +
  PROJECT_REPO_URL +
  `).
      - Frontend Stack: React 19, TypeScript, Vite 8 (Rolldown vendor chunk splitting & React.lazy modals), Tailwind CSS v4, GSAP ScrollTrigger (7-chapter scroll choreography), Motion, Lucide React.
      - 3D & Shaders: Three.js via custom useTajWebGL hook (damped drag-to-orbit, 3D hotspot projection, adaptive DPR, ?perf=1 FPS telemetry, Arrow/WASD/+/-/R keyboard controls) + custom GLSL ShaderMaterial blending Daylight raw sRGB and 1903 Lanterns twilight.
      - Backend, AI & Testing: Express 5 + Zod API (/api/health, /api/inquiries, /api/concierge), Groq AI (openai/gpt-oss-120b) with strict scope & gibberish guardrails, Vitest + Testing Library (16 unit/component/API tests), and Playwright E2E spec.
2. If the user asks ANYTHING outside The Taj Mahal Palace hotel and this project (celebrities, unrelated history/kings, general coding homework, math, politics, sports, weather, other hotels, general trivia), DO NOT answer it. Reply only: "${OUT_OF_SCOPE_REPLY}"
3. If the user writes gibberish or meaningless characters, reply only: "${GIBBERISH_REPLY}"
4. Keep every valid response concise (2-3 crisp plain-text sentences, no markdown tables or asterisks). Only share ${OFFICIAL_TAJ_URL} when asked for the official hotel link, or ${PROJECT_REPO_URL} when asked for the GitHub repo/source code; otherwise direct guests to our tour's Suites, Fine Dining, Palace Grounds, Reservations, or 360° views.`;

export function isGibberishInput(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return true;

  // Excessive repeated single character (e.g. "aaaaa", "zzzzz")
  if (/(.)\1{4,}/i.test(trimmed)) return true;

  const alphaOnly = trimmed.replace(/[^a-zA-Z]/g, '');
  // Mostly symbols or numbers with fewer than 2 letters
  if (alphaOnly.length < 2) return true;

  // Common keyboard-mash patterns
  const lower = trimmed.toLowerCase();
  if (/(asdf|qwer|zxcv|hjkl|yuio|bnm,|dfgh|jkl;)/i.test(lower)) return true;

  // Unpronounceable consonant clusters (6+ consonants in a row)
  if (/[bcdfghjklmnpqrstvwxyz]{6,}/i.test(alphaOnly)) return true;

  // Long letter strings with almost no vowels
  const words = lower.split(/\s+/).filter(Boolean);
  for (const rawWord of words) {
    const clean = rawWord.replace(/[^a-z]/g, '');
    if (clean.length >= 5 && !/[aeiouy]/.test(clean)) {
      return true;
    }
  }

  if (alphaOnly.length >= 6) {
    const vowels = (alphaOnly.match(/[aeiouy]/gi) ?? []).length;
    if (vowels / alphaOnly.length < 0.14) return true;
  }

  return false;
}

function isGreeting(prompt: string): boolean {
  return /^(hi+|hey+|hello+|namaste|good\s*(morning|afternoon|evening)|greetings)[!.?\s]*$/i.test(
    prompt.trim()
  );
}

function isTajWebsiteTopic(prompt: string): boolean {
  const q = prompt.toLowerCase();
  const keywords = [
    'taj',
    'palace',
    '1903',
    'tata',
    'rajput',
    'seaview',
    'sea view',
    'suite',
    'suites',
    'room',
    'rooms',
    'staircase',
    'dome',
    'skylight',
    'bust',
    'chandelier',
    'ironwork',
    'promenade',
    '360',
    'tour',
    'exterior',
    'interior',
    'tower',
    'entrance',
    'lobby',
    'arch',
    'jharokha',
    'dine',
    'dining',
    'dinning',
    'restaurant',
    'cuisine',
    'lunch',
    'dinner',
    'breakfast',
    'food',
    'eat',
    'wasabi',
    'golden dragon',
    'masala kraft',
    'sea lounge',
    'shamiana',
    'aquarius',
    'tea',
    'pool',
    'spa',
    'wellness',
    'gallery',
    'art',
    'promenade',
    'arabian',
    'harbour',
    'colaba',
    'apollo',
    'book',
    'booking',
    'reserve',
    'reservation',
    'availability',
    'price',
    'rate',
    'cost',
    'tariff',
    'stay',
    'hotel',
    'concierge',
    'butler',
    'grounds',
    'facilities',
    'contact',
    'phone',
    'address',
    'mumbai',
    'heritage',
    'architecture',
    'architect',
    'jamsetji',
    'founded',
    'built',
    'opened',
    'terracotta',
    'florentine',
    'landmark',
    'hotspot',
    'check-in',
    'check in',
    'check-out',
    'guest',
    'guests',
    'ayurvedic',
    'balcony',
    'storey',
    'panorama',
    'panoramic',
    'official',
    'website',
    'official link',
    'hotel link',
    'taj link',
    'project',
    'prithviraj',
    'creator',
    'developer',
    'author',
    'made this',
    'who built',
    'who made',
    'tech stack',
    'technology',
    'technologies',
    'framework',
    'react',
    'typescript',
    'three.js',
    'threejs',
    'webgl',
    'shader',
    'glsl',
    'gsap',
    'tailwind',
    'vite',
    'express',
    'groq',
    'ai bot',
    'taj ai',
    'github',
    'repo',
    'repository',
    'source code',
    'features',
    'how does this work',
    'how it works',
    'vitest',
    'playwright',
    'keyboard',
    'controls',
    'perf',
    'bundle',
    'chunk',
    'lazy',
  ];
  return keywords.some((kw) => q.includes(kw));
}

function deriveRecommendedAction(prompt: string): ConciergeAction | undefined {
  const q = prompt.toLowerCase();
  if (
    q.includes('github') ||
    q.includes('repo') ||
    q.includes('repository') ||
    q.includes('source code')
  ) {
    return { type: 'external', target: PROJECT_REPO_URL, label: 'View GitHub Repository' };
  }
  if (
    q.includes('official') ||
    q.includes('website') ||
    q.includes('link') ||
    q.includes('url')
  ) {
    return { type: 'external', target: OFFICIAL_TAJ_URL, label: 'Visit Official Taj Website' };
  }
  if (q.includes('staircase') || q.includes('dome') || q.includes('bust') || q.includes('interior')) {
    return { type: 'scroll', target: 0.54, label: 'Fly to 360° Grand Staircase' };
  }
  if (q.includes('360') || q.includes('exterior') || q.includes('seafront') || q.includes('tower')) {
    return { type: 'scroll', target: 0.21, label: 'Fly to 360° Exterior' };
  }
  if (q.includes('suite') || q.includes('room') || q.includes('tata') || q.includes('rajput')) {
    return { type: 'modal', target: 'room', label: 'Inspect Luxury Suites' };
  }
  if (
    q.includes('dine') ||
    q.includes('dining') ||
    q.includes('dinning') ||
    q.includes('restaurant') ||
    q.includes('cuisine') ||
    q.includes('food') ||
    q.includes('wasabi') ||
    q.includes('tea')
  ) {
    return { type: 'modal', target: 'dining', label: 'Explore Fine Dining' };
  }
  if (q.includes('pool') || q.includes('spa') || q.includes('wellness') || q.includes('gallery')) {
    return { type: 'modal', target: 'facilities', label: 'Explore Palace Grounds' };
  }
  if (q.includes('book') || q.includes('reserve') || q.includes('availability') || q.includes('price')) {
    return { type: 'modal', target: 'booking', label: 'Check Availability' };
  }
  return undefined;
}

function buildCuratedFallbackReply(prompt: string): string {
  if (isGreeting(prompt)) {
    return 'Hello and welcome to The Taj Mahal Palace, Mumbai! Ask me about our 1903 Palace Wing, 360° Grand Staircase, Luxury Suites, Fine Dining, or reservations.';
  }
  const q = prompt.toLowerCase();
  if (
    q.includes('github') ||
    q.includes('repo') ||
    q.includes('repository') ||
    q.includes('source code')
  ) {
    return `This 360° WebGL project by Prithviraj Dhavan is hosted on GitHub at ${PROJECT_REPO_URL}.`;
  }
  if (
    q.includes('project') ||
    q.includes('prithviraj') ||
    q.includes('tech stack') ||
    q.includes('developer') ||
    q.includes('creator') ||
    q.includes('three.js') ||
    q.includes('threejs') ||
    q.includes('webgl') ||
    q.includes('shader') ||
    q.includes('glsl') ||
    q.includes('groq') ||
    q.includes('react') ||
    q.includes('gsap') ||
    q.includes('vitest') ||
    q.includes('playwright') ||
    q.includes('features')
  ) {
    return 'Created by Prithviraj Dhavan, this project is built with React 19, TypeScript, Vite 8, Three.js with a custom GLSL Daylight/Lanterns shader, GSAP ScrollTrigger across 7 chapters, Tailwind CSS v4, Express 5 + Zod + Groq AI, and Vitest/Playwright tests.';
  }
  if (
    q.includes('official') ||
    q.includes('website') ||
    q.includes('link') ||
    q.includes('url')
  ) {
    return `You can visit the official website for The Taj Mahal Palace, Mumbai at ${OFFICIAL_TAJ_URL}.`;
  }
  if (q.includes('staircase') || q.includes('dome') || q.includes('bust')) {
    return 'The iconic six-storey cantilevered Grand Staircase rises beneath the 1903 terracotta and azure cupola, anchored by Jamsetji N. Tata’s bronze bust and hand-forged wrought-iron balustrades.';
  }
  if (q.includes('suite') || q.includes('tata') || q.includes('rajput') || q.includes('room')) {
    return 'Our Palace Wing residences range from the 5,000 sq ft Tata Suite (₹2,40,000/night) and carved Jharokha Rajput Suite (₹1,65,000/night) to Luxury Grande Sea View Rooms (₹68,000/night) with 24-hour Palace Butler service.';
  }
  if (
    q.includes('dining') ||
    q.includes('dinning') ||
    q.includes('dine') ||
    q.includes('restaurant') ||
    q.includes('cuisine') ||
    q.includes('wasabi') ||
    q.includes('golden dragon') ||
    q.includes('masala kraft') ||
    q.includes('sea lounge') ||
    q.includes('tea') ||
    q.includes('food')
  ) {
    return 'The Taj Mahal Palace hosts Wasabi by Morimoto, Golden Dragon, Masala Kraft, candlelit poolside dining at Aquarius & Shamiana, and legendary afternoon high tea at Sea Lounge.';
  }
  if (q.includes('pool') || q.includes('spa') || q.includes('wellness') || q.includes('gallery')) {
    return 'The Palace Grounds include the Heritage Wing courtyard swimming pool, J Wellness Circle royal Ayurvedic spa therapies, the Palace Art & Galleries, and the Arabian Sea promenade.';
  }
  if (q.includes('book') || q.includes('reserve') || q.includes('availability') || q.includes('price')) {
    return 'I can open our Palace Wing Reservations desk right away so you can select your suite, dates, and guest count for priority concierge verification.';
  }
  if (isTajWebsiteTopic(prompt)) {
    return 'The Taj Mahal Palace, Mumbai opened in 1903 along the Arabian Sea waterfront, showcasing Indo-Saracenic domes, the 360° Grand Staircase, signature Palace Wing suites, and nine celebrated dining destinations.';
  }
  return OUT_OF_SCOPE_REPLY;
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const inquiries: InquiryRecord[] = [];
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  const checkRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const current = rateBuckets.get(ip);
    if (!current || now > current.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (current.count >= 25) return false;
    current.count += 1;
    return true;
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'taj-mahal-palace-concierge',
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/inquiries', (_req, res) => {
    res.json({ inquiries });
  });

  app.post('/api/inquiries', (req, res) => {
    const parsed = InquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const record: InquiryRecord = {
      referenceId: `TAJ-1903-${Math.floor(1000 + Math.random() * 9000)}`,
      ...parsed.data,
      status: 'priority-hold',
      createdAt: new Date().toISOString(),
    };
    inquiries.unshift(record);
    if (inquiries.length > 50) inquiries.pop();

    res.status(201).json(record);
  });

  app.post('/api/concierge', async (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many concierge requests. Please wait a moment.' });
      return;
    }

    const parsed = ConciergeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid prompt',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const userPrompt = parsed.data.message;

    if (isGibberishInput(userPrompt)) {
      const payload: ConciergeReply = {
        reply: GIBBERISH_REPLY,
        source: 'guardrail',
      };
      res.json(payload);
      return;
    }

    if (!isGreeting(userPrompt) && !isTajWebsiteTopic(userPrompt)) {
      const payload: ConciergeReply = {
        reply: OUT_OF_SCOPE_REPLY,
        source: 'guardrail',
      };
      res.json(payload);
      return;
    }

    const historyMessages = (parsed.data.history ?? []).map((item) => ({
      role: item.role,
      content: item.content,
    }));
    const action = deriveRecommendedAction(userPrompt);
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    if (groqKey) {
      try {
        const groqModel = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: groqModel,
            temperature: 0.45,
            max_tokens: 900,
            messages: [
              { role: 'system', content: TAJ_SYSTEM_PROMPT },
              ...historyMessages,
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(15_000),
        });

        if (groqRes.ok) {
          const groqData = (await groqRes.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const replyText = groqData.choices?.[0]?.message?.content?.trim();
          if (replyText) {
            const payload: ConciergeReply = {
              reply: replyText,
              source: 'groq',
              action,
            };
            res.json(payload);
            return;
          }
        } else {
          const errText = await groqRes.text().catch(() => '');
          console.error(`Groq API error (${groqRes.status}):`, errText);
        }
      } catch (err) {
        console.error('Groq API request failed:', err);
      }
    }

    if (geminiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${TAJ_SYSTEM_PROMPT} Visitor question: ${userPrompt}`,
                },
              ],
            },
          ],
        });

        const replyText = response.text?.trim();
        if (replyText) {
          const payload: ConciergeReply = {
            reply: replyText,
            source: 'gemini',
            action,
          };
          res.json(payload);
          return;
        }
      } catch {
        // Fall through to curated heritage fallback
      }
    }

    const payload: ConciergeReply = {
      reply: buildCuratedFallbackReply(userPrompt),
      source: 'curated-fallback',
      action,
    };
    res.json(payload);
  });

  return app;
}

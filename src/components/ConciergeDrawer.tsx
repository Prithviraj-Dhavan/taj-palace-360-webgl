import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, RotateCcw, Send, X } from 'lucide-react';
import { scrollToProgress, type ModalType } from '../data/tourData';

interface ConciergeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenModal: (type: ModalType) => void;
  queuedPrompt?: string | null;
  onConsumeQueuedPrompt?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'concierge';
  text: string;
  action?: {
    type: 'scroll' | 'modal' | 'external';
    target: number | ModalType | string;
    label: string;
  };
}

function renderMessageText(text: string, isUser: boolean) {
  const urlPattern = /(https?:\/\/[^\s)]+)/g;
  const parts = text.split(urlPattern);
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      const cleanUrl = part.replace(/[.,!?;:]+$/, '');
      const trailing = part.slice(cleanUrl.length);
      return (
        <span key={`${cleanUrl}-${idx}`}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noreferrer"
            className={`underline underline-offset-2 transition-opacity hover:opacity-80 ${
              isUser ? 'text-[#0B0A09] font-semibold' : 'text-[#E5CA9B]'
            }`}
          >
            {cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }
    return part;
  });
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'concierge',
  text: 'Welcome to The Taj Mahal Palace, Mumbai. Ask me about our 1903 architecture, 360° viewpoints, luxury suites, fine dining, or reservations.',
};

const QUICK_CARDS = [
  {
    eyebrow: '360° Architecture',
    title: 'Grand Staircase Atrium',
    prompt: 'Tell me about the 1903 Grand Staircase',
  },
  {
    eyebrow: 'Palace Wing',
    title: 'Arabian Sea Suites',
    prompt: 'Which suites overlook the Arabian Sea?',
  },
  {
    eyebrow: 'Culinary',
    title: 'Fine Dining Guide',
    prompt: 'Recommend fine dining for tonight',
  },
  {
    eyebrow: 'Engineering',
    title: 'Tech Stack & GitHub',
    prompt: 'Who built this project and what is the tech stack?',
  },
];

const SUGGESTED_PROMPTS = [
  'Tell me about the 1903 Grand Staircase',
  'Give me the official link of Taj Mahal Palace',
  'Recommend fine dining for tonight',
];

export function ConciergeDrawer({
  isOpen,
  onClose,
  onOpenModal,
  queuedPrompt,
  onConsumeQueuedPrompt,
}: ConciergeDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const uniqueInputName = `taj_bot_query_${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Focus & Escape handling when drawer opens/closes (keeps chat state alive while site stays open)
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const sendPromptRef = useRef<(promptText: string) => Promise<void>>(async () => {});

  // Always auto-scroll so newly typed questions & AI answers stay immediately visible
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [messages, loading, isOpen]);

  // Automatically submit queued monument questions triggered from 3D hotspots
  useEffect(() => {
    if (!isOpen || !queuedPrompt) return;
    const promptToSend = queuedPrompt;
    onConsumeQueuedPrompt?.();
    void sendPromptRef.current(promptToSend);
  }, [isOpen, queuedPrompt, onConsumeQueuedPrompt]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const history = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.text,
      }));

    try {
      const res = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history }),
      });

      if (!res.ok) throw new Error('Taj AI Bot unavailable');
      const data = (await res.json()) as {
        reply: string;
        action?: ChatMessage['action'];
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'concierge',
          text: data.reply,
          action: data.action,
        },
      ]);
    } catch {
      // Offline graceful response when backend dev server is not running
      const q = trimmed.toLowerCase();
      const looksGibberish =
        /(.)\1{4,}/i.test(trimmed) ||
        /(asdf|qwer|zxcv|hjkl)/i.test(q) ||
        /[bcdfghjklmnpqrstvwxyz]{6,}/i.test(trimmed.replace(/[^a-zA-Z]/g, '')) ||
        trimmed.replace(/[^a-zA-Z]/g, '').length < 2;

      const isGreeting =
        /^(hi+|hey+|hello+|namaste|good\s*(morning|afternoon|evening))[!.?\s]*$/i.test(trimmed);
      const isTajTopic =
        /(taj|palace|1903|tata|rajput|suite|room|staircase|dome|360|din|dinning|food|wasabi|tea|pool|spa|wellness|gallery|book|reserve|availability|price|stay|hotel|mumbai|official|website|project|prithviraj|tech stack|react|three|webgl|glsl|shader|gsap|groq|github|repo)/i.test(
          q
        );

      let text =
        "I don't know about that — I can only help with questions about The Taj Mahal Palace, Mumbai and this 360° WebGL project (its features, tech stack, suites, fine dining, grounds, and reservations).";
      let action: ChatMessage['action'] | undefined;

      if (looksGibberish) {
        text =
          "I couldn't understand that. Please ask a clear question about The Taj Mahal Palace, Mumbai or this project.";
      } else if (isGreeting) {
        text =
          'Hello and welcome to The Taj Mahal Palace, Mumbai! Ask me about our 1903 Palace Wing, 360° Grand Staircase, Luxury Suites, Fine Dining, or this project.';
      } else if (q.includes('github') || q.includes('repo') || q.includes('source code')) {
        text =
          'This 360° WebGL project by Prithviraj Dhavan is hosted at https://github.com/Prithviraj-Dhavan/taj-palace-360-webgl.';
        action = {
          type: 'external',
          target: 'https://github.com/Prithviraj-Dhavan/taj-palace-360-webgl',
          label: 'View GitHub Repository',
        };
      } else if (
        q.includes('project') ||
        q.includes('prithviraj') ||
        q.includes('tech stack') ||
        q.includes('developer') ||
        q.includes('webgl') ||
        q.includes('glsl') ||
        q.includes('shader') ||
        q.includes('groq')
      ) {
        text =
          'Created by Prithviraj Dhavan, this project combines React 19, TypeScript, Vite 8, Three.js + custom GLSL shaders, GSAP ScrollTrigger, Tailwind CSS v4, Express 5 + Groq AI, and Vitest/Playwright tests.';
      } else if (q.includes('official') || q.includes('website') || q.includes('link')) {
        text =
          'You can visit the official website for The Taj Mahal Palace, Mumbai at https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai.';
        action = {
          type: 'external',
          target: 'https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai',
          label: 'Visit Official Taj Website',
        };
      } else if (isTajTopic) {
        text =
          'Our 1903 Palace Wing blends Indo-Saracenic domes, the six-storey cantilevered Grand Staircase, and signature harbourfront suites and dining.';
        action = q.includes('staircase')
          ? { type: 'scroll', target: 0.54, label: 'Fly to 360° Grand Staircase' }
          : q.includes('suite')
            ? { type: 'modal', target: 'room', label: 'Inspect Luxury Suites' }
            : q.includes('din') || q.includes('food')
              ? { type: 'modal', target: 'dining', label: 'Explore Fine Dining' }
              : undefined;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'concierge',
          text,
          action,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };
  sendPromptRef.current = sendPrompt;

  const handleAction = (action: NonNullable<ChatMessage['action']>) => {
    if (action.type === 'external' && typeof action.target === 'string') {
      window.open(action.target, '_blank', 'noopener,noreferrer');
      return;
    }
    onClose();
    if (action.type === 'scroll' && typeof action.target === 'number') {
      scrollToProgress(action.target, 1.6);
    } else if (action.type === 'modal' && typeof action.target === 'string') {
      onOpenModal(action.target as ModalType);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex justify-end bg-[#050403]/65 p-0 backdrop-blur-md sm:p-3.5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="concierge-drawer-title"
        >
          <motion.aside
            initial={{ x: '100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.4 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-[440px] flex-col overflow-hidden border-l border-[#C6A46C]/40 bg-gradient-to-b from-[#1E1610] via-[#120D0A] to-[#0B0907] text-[#F6F2EA] shadow-[0_32px_96px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,243,214,0.16)] sm:rounded-[28px] sm:border"
          >
            {/* Subtle Palace Dome Crown Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(229,202,155,0.22),transparent_70%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-2 h-px bg-gradient-to-r from-transparent via-[#E5CA9B]/45 to-transparent"
            />

            {/* Decorative Architectural Dome Arch Filigree */}
            <svg
              aria-hidden="true"
              viewBox="0 0 440 24"
              className="pointer-events-none relative z-10 h-4 w-full shrink-0 text-[#C6A46C]/35"
              preserveAspectRatio="none"
            >
              <path
                d="M0 22 Q110 22 175 10 Q220 2 220 2 Q220 2 265 10 Q330 22 440 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#C6A46C]/20 bg-[#15100C]/75 px-5 pt-2 pb-4 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E5CA9B]/60 bg-gradient-to-br from-[#2B1F14] via-[#1A130D] to-[#0D0A08] shadow-[0_0_24px_rgba(198,164,108,0.3)]">
                  <span aria-hidden="true" className="text-xl leading-none">
                    🤖
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#15100C] bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-[9px] font-semibold tracking-[0.24em] text-[#E5CA9B] uppercase">
                    <span>The Taj Mahal Palace · 1903</span>
                    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
                      <span className="h-1.5 w-0.5 animate-pulse rounded-full bg-emerald-400" />
                      <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-emerald-400 [animation-delay:150ms]" />
                      <span className="h-2 w-0.5 animate-pulse rounded-full bg-emerald-400 [animation-delay:300ms]" />
                    </span>
                  </div>
                  <h2
                    id="concierge-drawer-title"
                    className="font-editorial text-2xl leading-tight text-[#FFFFFF]"
                  >
                    Taj AI Bot
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMessages([WELCOME_MESSAGE])}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="cursor-pointer rounded-full border border-[#C6A46C]/25 bg-[#F6F2EA]/5 p-2 text-[#D1C5B6] transition-all hover:border-[#C6A46C]/70 hover:text-[#FFFFFF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Taj AI Bot"
                  className="cursor-pointer rounded-full border border-[#C6A46C]/35 bg-[#F6F2EA]/5 p-2 text-[#F6F2EA] transition-all duration-300 hover:rotate-90 hover:border-[#C6A46C] hover:bg-[#C6A46C] hover:text-[#0B0A09]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable Chat Thread */}
            <div className="taj-scroll relative z-10 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex items-end gap-2.5 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'concierge' && (
                    <div
                      aria-hidden="true"
                      className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C6A46C]/45 bg-[#1B140E] text-xs shadow-sm"
                    >
                      🤖
                    </div>
                  )}

                  <div
                    className={`flex max-w-[82%] flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed sm:text-sm ${
                        msg.role === 'user'
                          ? 'rounded-br-sm bg-gradient-to-br from-[#E5CA9B] via-[#D8B880] to-[#C6A46C] font-medium text-[#0B0A09] shadow-[0_8px_24px_rgba(198,164,108,0.22)]'
                          : 'rounded-bl-sm border border-[#C6A46C]/28 bg-gradient-to-b from-[#1D1610]/95 to-[#140F0B]/95 text-[#F6F2EA] shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,243,214,0.08)]'
                      }`}
                    >
                      {renderMessageText(msg.text, msg.role === 'user')}
                    </div>
                    {msg.action &&
                      (msg.action.type === 'external' ? (
                        <a
                          href={String(msg.action.target)}
                          target="_blank"
                          rel="noreferrer"
                          className="group mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5CA9B]/60 bg-[#1B140E]/90 px-4 py-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#E5CA9B] uppercase shadow-md transition-all hover:border-[#E5CA9B] hover:bg-gradient-to-r hover:from-[#C6A46C] hover:to-[#E5CA9B] hover:text-[#0B0A09]"
                        >
                          <span>{msg.action.label}</span>
                          <ArrowUpRight
                            className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAction(msg.action!)}
                          className="group mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5CA9B]/60 bg-[#1B140E]/90 px-4 py-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#E5CA9B] uppercase shadow-md transition-all hover:border-[#E5CA9B] hover:bg-gradient-to-r hover:from-[#C6A46C] hover:to-[#E5CA9B] hover:text-[#0B0A09]"
                        >
                          <span>{msg.action.label}</span>
                          <ArrowUpRight
                            className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                  </div>
                </motion.div>
              ))}

              {messages.length === 1 && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {QUICK_CARDS.map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => void sendPrompt(card.prompt)}
                      className="liquid-glass group cursor-pointer rounded-2xl p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E5CA9B]"
                    >
                      <span className="block text-[8px] font-semibold tracking-[0.22em] text-[#E5CA9B] uppercase">
                        {card.eyebrow}
                      </span>
                      <span className="font-editorial mt-1 block text-base leading-snug text-[#FFFFFF] group-hover:text-[#FFF3D6]">
                        {card.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {loading && (
                <div className="flex items-end gap-2.5">
                  <div
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C6A46C]/45 bg-[#1B140E] text-xs"
                  >
                    🤖
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#C6A46C]/25 bg-[#17110C] px-4 py-3 text-xs text-[#E5CA9B]">
                    <span className="flex gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E5CA9B] [animation-delay:-0.25s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E5CA9B] [animation-delay:-0.12s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E5CA9B]" />
                    </span>
                    <span className="tracking-wider">Thinking…</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} aria-hidden="true" className="h-px shrink-0" />
            </div>

            {/* Bottom Prompt Dock */}
            <div className="relative z-10 space-y-3 border-t border-[#C6A46C]/20 bg-[#100C09]/95 px-4 pt-3.5 pb-4 backdrop-blur-xl">
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendPrompt(p)}
                    className="cursor-pointer rounded-full border border-[#C6A46C]/25 bg-[#19130E] px-3 py-1.5 text-[10px] font-medium text-[#E7DDD0] transition-all hover:border-[#E5CA9B]/70 hover:bg-[#241B14] hover:text-[#FFFFFF]"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <form
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPrompt(input);
                }}
                className="flex items-center gap-2 rounded-full border border-[#C6A46C]/40 bg-[#0A0806] p-1.5 pl-4 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] transition-colors focus-within:border-[#E5CA9B]"
              >
                <label htmlFor="concierge-prompt-input" className="sr-only">
                  Ask Taj AI Bot
                </label>
                <input
                  ref={inputRef}
                  id="concierge-prompt-input"
                  name={uniqueInputName}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-lpignore="true"
                  data-form-type="other"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about suites, 1903 dome, or dining…"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[#F6F2EA] placeholder:text-[#8E8272] outline-none sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#E5CA9B] via-[#D8B880] to-[#C6A46C] text-[#0B0A09] shadow-[0_4px_16px_rgba(198,164,108,0.35)] transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

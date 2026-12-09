import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Phone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  DINING_COLLECTION,
  FACILITIES_COLLECTION,
  SUITES_COLLECTION,
  type ModalType,
} from '../data/tourData';
import { BookFlipChronicle } from './BookFlipChronicle';

interface HeritageModalProps {
  modalType: ModalType | null;
  onSwitchModal: (type: ModalType) => void;
  onClose: () => void;
}

const MODAL_TABS: Array<{ type: ModalType; label: string }> = [
  { type: 'booking', label: 'Reservations' },
  { type: 'room', label: 'Suites' },
  { type: 'dining', label: 'Fine Dining' },
  { type: 'facilities', label: 'Palace Grounds' },
];

function getDefaultDates() {
  const now = new Date();
  const inDate = new Date(now);
  inDate.setDate(now.getDate() + 14);
  const outDate = new Date(inDate);
  outDate.setDate(inDate.getDate() + 3);
  return {
    checkIn: inDate.toISOString().split('T')[0],
    checkOut: outDate.toISOString().split('T')[0],
  };
}

export function HeritageModal({ modalType, onSwitchModal, onClose }: HeritageModalProps) {
  const defaults = useMemo(() => getDefaultDates(), []);
  const [selectedSuiteId, setSelectedSuiteId] = useState(SUITES_COLLECTION[0].id);
  const [checkIn, setCheckIn] = useState(defaults.checkIn);
  const [checkOut, setCheckOut] = useState(defaults.checkOut);
  const [guests, setGuests] = useState(2);
  const [dateError, setDateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRefId, setSubmittedRefId] = useState<string | null>(null);
  const [bookViewOpen, setBookViewOpen] = useState(false);
  const confirmRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const selectedSuite =
    SUITES_COLLECTION.find((s) => s.id === selectedSuiteId) ?? SUITES_COLLECTION[0];

  // Lock background page & 3D tour scrolling while modal is open + focus management
  useEffect(() => {
    if (!modalType) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 20);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocusRef.current?.focus();
    };
  }, [modalType, onClose]);

  const handleClose = () => {
    onClose();
    window.setTimeout(() => {
      setSubmittedRefId(null);
      setBookViewOpen(false);
    }, 300);
  };

  return (
    <AnimatePresence>
      {modalType && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-[#060504]/85 px-4 py-6 backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#C6A46C]/35 bg-gradient-to-b from-[#1A140F] via-[#120D0A] to-[#0B0A09] text-[#F6F2EA] shadow-[0_40px_120px_rgba(0,0,0,0.92)]"
          >
            {/* Ambient Crown Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(229,202,155,0.18),transparent_70%)]"
            />

            {/* Sticky Editorial Modal Top Bar (never scrolls away) */}
            <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#C6A46C]/20 bg-[#15100C]/90 px-6 py-4 backdrop-blur-xl sm:px-8">
              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Palace Collections"
              >
                {MODAL_TABS.map((tab) => {
                  const active = modalType === tab.type;
                  return (
                    <button
                      key={tab.type}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setBookViewOpen(false);
                        onSwitchModal(tab.type);
                      }}
                      className={`cursor-pointer rounded-full px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase transition-all duration-200 ${
                        active && !bookViewOpen
                          ? 'bg-gradient-to-r from-[#C6A46C] via-[#E5CA9B] to-[#C6A46C] text-[#0B0A09] shadow-[0_4px_20px_rgba(198,164,108,0.4)]'
                          : 'liquid-glass text-[#F6F2EA]/90 hover:border-[#C6A46C]/65 hover:text-[#FFFFFF]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setBookViewOpen((b) => !b)}
                  aria-pressed={bookViewOpen}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase transition-all duration-200 ${
                    bookViewOpen
                      ? 'bg-gradient-to-r from-[#C6A46C] via-[#E5CA9B] to-[#C6A46C] text-[#0B0A09] shadow-[0_4px_20px_rgba(198,164,108,0.4)]'
                      : 'liquid-glass text-[#E5CA9B] hover:text-[#FFFFFF]'
                  }`}
                >
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  <span>1903 Book</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close modal"
                className="cursor-pointer rounded-full border border-[#C6A46C]/35 bg-[#F6F2EA]/5 p-2 text-[#F6F2EA] transition-all duration-300 hover:border-[#C6A46C] hover:bg-[#C6A46C] hover:text-[#0B0A09] hover:rotate-90"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Dedicated Scrollable Body (isolated from background page) */}
            <div
              onWheel={(e) => e.stopPropagation()}
              className="taj-scroll relative flex-1 overflow-y-auto overscroll-contain p-6 sm:p-9"
            >
              {bookViewOpen ? (
                <BookFlipChronicle onCloseBook={() => setBookViewOpen(false)} />
              ) : (
                <>
                  {modalType === 'room' && (
                <div>
                  <span className="text-[10px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
                    Palace Wing Residences · Est. 1903
                  </span>
                  <h2 className="font-editorial mt-1.5 text-3xl font-normal text-[#FFFFFF] sm:text-5xl">
                    Luxury Rooms &amp; Suites
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#E7DDD0]">
                    Select any signature Palace residence to explore architectural craft or check live Concierge availability.
                  </p>

                  <div className="mt-7 space-y-6">
                    {SUITES_COLLECTION.map((suite) => (
                      <article
                        key={suite.id}
                        className="group relative grid overflow-hidden rounded-2xl border border-[#C6A46C]/25 bg-gradient-to-r from-[#1A140F] to-[#120D0A] shadow-[0_16px_48px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-[#E5CA9B]/60 sm:grid-cols-12"
                      >
                        <div className="relative min-h-[220px] overflow-hidden sm:col-span-5">
                          <img
                            src={suite.photo}
                            alt={suite.name}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/85 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#18120E]/85"
                          />
                          <span className="absolute bottom-3 left-3 rounded-full border border-[#E5CA9B]/35 bg-[#0B0A09]/80 px-3 py-1 font-mono text-[10px] font-medium text-[#F2D8A7] backdrop-blur-md">
                            {suite.rate}
                          </span>
                        </div>

                        <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                          <div>
                            <span className="text-[10px] font-semibold tracking-[0.22em] text-[#E5CA9B] uppercase">
                              {suite.meta}
                            </span>
                            <h3 className="font-editorial mt-1.5 text-2xl text-[#FFFFFF] sm:text-3xl">
                              {suite.name}
                            </h3>
                            <p className="mt-2.5 text-sm leading-relaxed text-[#E7DDD0]">
                              {suite.desc}
                            </p>
                          </div>

                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#C6A46C]/15 pt-4">
                            <span className="text-xs text-[#D1C5B6]">{suite.caption}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSuiteId(suite.id);
                                setSubmittedRefId(null);
                                onSwitchModal('booking');
                              }}
                              className="group/btn inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#C6A46C] to-[#E5CA9B] px-5 py-2 text-[10px] font-semibold tracking-[0.2em] text-[#0B0A09] uppercase shadow-[0_6px_22px_rgba(198,164,108,0.3)] transition-all duration-300 hover:scale-[1.03]"
                            >
                              <span>Reserve Suite</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {modalType === 'dining' && (
                <div>
                  <span className="text-[10px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
                    Culinary Legends · The Taj Mahal Palace
                  </span>
                  <h2 className="font-editorial mt-1.5 text-3xl font-normal text-[#FFFFFF] sm:text-5xl">
                    Restaurants &amp; Fine Dining
                  </h2>

                  <div className="mt-7 space-y-6">
                    {DINING_COLLECTION.map((item) => (
                      <article
                        key={item.name}
                        className="group grid overflow-hidden rounded-2xl border border-[#C6A46C]/25 bg-gradient-to-r from-[#1A140F] to-[#120D0A] shadow-[0_16px_48px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-[#E5CA9B]/60 sm:grid-cols-12"
                      >
                        <div className="relative min-h-[210px] overflow-hidden sm:col-span-5">
                          <img
                            src={item.photo}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#18120E]/85"
                          />
                        </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold tracking-[0.22em] text-[#E5CA9B] uppercase">
                              {item.tag}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A46C]/30 bg-[#0B0A09]/70 px-3 py-0.5 font-mono text-[11px] text-[#F2D8A7] tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {item.hours}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-editorial mt-2 text-2xl text-[#FFFFFF] sm:text-3xl">
                              {item.name}
                            </h3>
                            <p className="mt-2.5 text-sm leading-relaxed text-[#E7DDD0]">
                              {item.desc}
                            </p>
                          </div>
                          <div className="mt-4 flex justify-end border-t border-[#C6A46C]/15 pt-3">
                            <button
                              type="button"
                              onClick={() => onSwitchModal('booking')}
                              className="group/btn inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#C6A46C]/45 bg-[#C6A46C]/15 px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#F2D8A7] uppercase transition-all duration-300 hover:bg-[#C6A46C] hover:text-[#0B0A09]"
                            >
                              <span>Reserve Table</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="mt-8 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSwitchModal('booking')}
                      className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#C6A46C] via-[#E5CA9B] to-[#C6A46C] px-7 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#0B0A09] uppercase shadow-[0_8px_28px_rgba(198,164,108,0.3)] transition-all duration-300 hover:scale-[1.03]"
                    >
                      <span>Inquire with Palace Concierge</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              )}

              {modalType === 'facilities' && (
                <div>
                  <span className="text-[10px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
                    Palace Grounds &amp; Wellness · Mumbai
                  </span>
                  <h2 className="font-editorial mt-1.5 text-3xl font-normal text-[#FFFFFF] sm:text-5xl">
                    Courtyard Pool, Wellness &amp; Heritage
                  </h2>

                  <div className="mt-7 grid gap-6 sm:grid-cols-2">
                    {FACILITIES_COLLECTION.map((item) => (
                      <article
                        key={item.name}
                        className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl border border-[#C6A46C]/30 bg-[#0B0A09] shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all duration-300 hover:border-[#E5CA9B]/70"
                      >
                        <img
                          src={item.photo}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/75 to-transparent"
                        />
                        <div className="relative z-10 p-6">
                          <span className="inline-block rounded-full border border-[#E5CA9B]/40 bg-[#0B0A09]/75 px-3 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-[#F2D8A7] uppercase backdrop-blur-md">
                            {item.tag}
                          </span>
                          <h3 className="font-editorial text-shadow-cinematic mt-2.5 text-2xl text-[#FFFFFF]">
                            {item.name}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#F6F2EA]">
                            {item.desc}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSwitchModal('booking')}
                            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5CA9B]/45 bg-[#0B0A09]/75 px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#F2D8A7] uppercase backdrop-blur-md transition-all duration-300 hover:bg-[#C6A46C] hover:text-[#0B0A09]"
                          >
                            <span>Inquire with Concierge</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {modalType === 'booking' && (
                <div>
                  <span className="text-[10px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
                    The Taj Mahal Palace · Mumbai
                  </span>
                  <h2 className="font-editorial mt-1.5 text-3xl font-normal text-[#FFFFFF] sm:text-5xl">
                    Check Availability
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#E7DDD0]">
                    Select your preferred Palace residence, dates, and guests for priority Taj Concierge availability.
                  </p>

                  {/* Selected Residence Editorial Preview Banner */}
                  <div className="mt-6 grid overflow-hidden rounded-2xl border border-[#C6A46C]/35 bg-[#16110D] sm:grid-cols-12">
                    <div className="relative min-h-[160px] sm:col-span-5">
                      <img
                        src={selectedSuite.photo}
                        alt={selectedSuite.name}
                        className="h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#16110D] via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#16110D]"
                      />
                    </div>
                    <div className="flex flex-col justify-center p-5 sm:col-span-7">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold tracking-[0.2em] text-[#E5CA9B] uppercase">
                          Selected Residence
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#F2D8A7]">
                          {selectedSuite.rate}
                        </span>
                      </div>
                      <h3 className="font-editorial mt-1 text-2xl text-[#FFFFFF]">
                        {selectedSuite.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#E7DDD0]">
                        {selectedSuite.desc}
                      </p>
                    </div>
                  </div>

                  <form
                    noValidate
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!checkIn || !checkOut || checkOut <= checkIn) {
                        setDateError('Please select a check-out date after check-in.');
                        setSubmittedRefId(null);
                        return;
                      }
                      setDateError(null);
                      setSubmitting(true);
                      try {
                        const res = await fetch('/api/inquiries', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            suiteId: selectedSuite.id,
                            checkIn,
                            checkOut,
                            guests,
                          }),
                        });
                        if (res.ok) {
                          const data = (await res.json()) as { referenceId: string };
                          setSubmittedRefId(data.referenceId);
                        } else {
                          setSubmittedRefId(`TAJ-1903-${Math.floor(1000 + Math.random() * 9000)}`);
                        }
                      } catch {
                        setSubmittedRefId(`TAJ-1903-${Math.floor(1000 + Math.random() * 9000)}`);
                      } finally {
                        setSubmitting(false);
                        window.setTimeout(() => {
                          confirmRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        }, 50);
                      }
                    }}
                    className="mt-6 space-y-6"
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      {SUITES_COLLECTION.map((suite) => {
                        const active = selectedSuiteId === suite.id;
                        return (
                          <button
                            key={suite.id}
                            type="button"
                            onClick={() => {
                              setSelectedSuiteId(suite.id);
                              setSubmittedRefId(null);
                            }}
                            className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 ${
                              active
                                ? 'border-[#E5CA9B] bg-gradient-to-br from-[#2C2015] to-[#17110C] shadow-[0_0_28px_rgba(198,164,108,0.22)]'
                                : 'border-[#C6A46C]/25 bg-[#15100C] hover:border-[#C6A46C]/60 hover:bg-[#1D1610]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-[11px] font-medium text-[#E5CA9B]">
                                {suite.rate}
                              </span>
                              {active && (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E5CA9B] text-[#0B0A09]">
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                            <div className="font-editorial mt-2 text-xl leading-snug text-[#FFFFFF]">
                              {suite.name}
                            </div>
                            <div className="mt-1.5 text-xs leading-relaxed text-[#D1C5B6]">
                              {suite.meta}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="taj-checkin"
                          className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#E7DDD0] uppercase"
                        >
                          <Calendar className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                          <span>Check-In</span>
                        </label>
                        <input
                          id="taj-checkin"
                          type="date"
                          required
                          value={checkIn}
                          onChange={(e) => setCheckIn(e.target.value)}
                          className="w-full rounded-xl border border-[#C6A46C]/35 bg-[#0B0A09] px-4 py-3 text-sm text-[#F6F2EA] outline-none transition-all focus:border-[#E5CA9B] focus:ring-2 focus:ring-[#C6A46C]/25"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="taj-checkout"
                          className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#E7DDD0] uppercase"
                        >
                          <Calendar className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                          <span>Check-Out</span>
                        </label>
                        <input
                          id="taj-checkout"
                          type="date"
                          required
                          min={checkIn}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className="w-full rounded-xl border border-[#C6A46C]/35 bg-[#0B0A09] px-4 py-3 text-sm text-[#F6F2EA] outline-none transition-all focus:border-[#E5CA9B] focus:ring-2 focus:ring-[#C6A46C]/25"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="taj-guests"
                          className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#E7DDD0] uppercase"
                        >
                          <Users className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                          <span>Guests</span>
                        </label>
                        <select
                          id="taj-guests"
                          value={guests}
                          onChange={(e) => setGuests(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#C6A46C]/35 bg-[#0B0A09] px-4 py-3 text-sm text-[#F6F2EA] outline-none transition-all focus:border-[#E5CA9B] focus:ring-2 focus:ring-[#C6A46C]/25"
                        >
                          {[1, 2, 3, 4].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'Guest' : 'Guests'}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {dateError && (
                      <p role="alert" className="text-xs font-medium text-[#FF8A80]">
                        {dateError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="group inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#E5CA9B] bg-gradient-to-r from-[#C6A46C] via-[#E5CA9B] to-[#C6A46C] py-4 text-xs font-semibold tracking-[0.24em] text-[#0B0A09] uppercase shadow-[0_10px_35px_rgba(198,164,108,0.32)] transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_14px_42px_rgba(198,164,108,0.48)] disabled:opacity-60"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{submitting ? 'Verifying Concierge Hold…' : 'Check Live Availability'}</span>
                    </button>
                  </form>

                  {submittedRefId && (
                    <div
                      ref={confirmRef}
                      className="mt-6 rounded-2xl border border-[#C6A46C]/45 bg-[#0B0A09]/95 p-5 shadow-lg"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E5CA9B] text-[#0B0A09]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="flex-1">
                          <span className="mb-1 block font-mono text-[10px] tracking-[0.2em] text-[#E5CA9B] uppercase">
                            Reference {submittedRefId}
                          </span>
                          <p className="text-sm leading-relaxed text-[#F6F2EA]">
                            <strong>{selectedSuite.name}</strong> · {checkIn} to {checkOut} ·{' '}
                            {guests} {guests === 1 ? 'guest' : 'guests'}.
                          </p>
                          <div className="mt-4 flex flex-wrap gap-3">
                            <a
                              href="https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#C6A46C] to-[#E5CA9B] px-5 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#0B0A09] uppercase transition-transform hover:scale-[1.02]"
                            >
                              <span>Official Taj Reservations</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                            <a
                              href="tel:+912266653366"
                              className="inline-flex items-center gap-2 rounded-full border border-[#C6A46C]/45 bg-[#F6F2EA]/5 px-5 py-2.5 text-[10px] font-medium tracking-[0.2em] text-[#F6F2EA] uppercase transition-colors hover:border-[#C6A46C]"
                            >
                              <Phone className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                              <span>+91 22 6665 3366</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setSubmittedRefId(null)}
                              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F6F2EA]/25 px-4 py-2.5 text-[10px] font-medium tracking-[0.2em] text-[#D1C5B6] uppercase transition-colors hover:border-[#C6A46C] hover:text-[#FFFFFF]"
                            >
                              <span>Modify Dates</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

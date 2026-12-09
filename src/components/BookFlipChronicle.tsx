import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { ASSETS } from '../data/tourData';

interface ChronicleSpread {
  folio: string;
  year: string;
  title: string;
  subtitle: string;
  body: string;
  photo: string;
  caption: string;
}

const CHRONICLE_SPREADS: ChronicleSpread[] = [
  {
    folio: 'Folio I',
    year: 'Est. December 16, 1903',
    title: 'The Grand Seafront Vision',
    subtitle: 'Commissioned by Jamsetji N. Tata',
    body: 'Designed in sweeping Indo-Saracenic Revival splendour, the 1903 Palace Wing crowned Mumbai harbour with Florentine terracotta domes, cantilevered teak verandahs, and India’s first licensed harbourfront bar and electric lifts.',
    photo: ASSETS.heroExterior,
    caption: 'The 1903 Palace Wing at dusk over the Arabian Sea',
  },
  {
    folio: 'Folio II',
    year: 'Palace Wing Residences',
    title: 'The Tata & Rajput Suites',
    subtitle: 'Hand-Carved Jharokha Stone & Silk',
    body: 'Each Palace residence preserves vaulted ceilings, Belgian crystal chandeliers, Burmese teakwood floors, and panoramic sea-facing bays paired with discreet 24-hour Palace Butler hospitality.',
    photo: ASSETS.nightJharokha,
    caption: 'Illuminated Jharokha arches overlooking Mumbai Harbour',
  },
  {
    folio: 'Folio III',
    year: 'Culinary Legacy',
    title: 'Wasabi, Golden Dragon & Sea Lounge',
    subtitle: 'Nine Signature Dining Destinations',
    body: 'From Morimoto’s contemporary Japanese omakase and Sichuan artistry at Golden Dragon to colonial silver high tea overlooking the promenade at Sea Lounge and candlelit courtyard evenings.',
    photo: ASSETS.gardenDining,
    caption: 'Lantern-lit fine dining along the private Palace courtyard',
  },
  {
    folio: 'Folio IV',
    year: 'Sanctuary & Art',
    title: 'Courtyard Pool & Living Museum',
    subtitle: 'J Wellness Circle & Palace Galleries',
    body: 'Beyond the seafront facade lies a tranquil palm-fringed courtyard pool, royal Ayurvedic healing rituals at J Wellness Circle, and curated museum-grade Indian modern and antique artworks.',
    photo: ASSETS.poolCourtyard,
    caption: 'The Heritage Wing Courtyard Oasis & Wellness Pavilion',
  },
];

export function BookFlipChronicle({ onCloseBook }: { onCloseBook: () => void }) {
  const [pageIndex, setPageIndex] = useState(0);

  const flipNext = () => setPageIndex((i) => Math.min(CHRONICLE_SPREADS.length - 1, i + 1));
  const flipPrev = () => setPageIndex((i) => Math.max(0, i - 1));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive 3D Archive · Page {pageIndex + 1} of {CHRONICLE_SPREADS.length}</span>
          </span>
          <h2 className="font-editorial mt-1 text-3xl font-normal text-[#FFFFFF] sm:text-4xl">
            The 1903 Palace Chronicle
          </h2>
        </div>

        <button
          type="button"
          onClick={onCloseBook}
          className="liquid-glass cursor-pointer rounded-full px-4 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#E5CA9B] uppercase transition-colors hover:text-[#FFFFFF]"
        >
          Back to Collection
        </button>
      </div>

      {/* Interactive 3D Book Spread */}
      <div className="book-perspective mx-auto max-w-4xl py-2">
        <div className="relative grid min-h-[380px] overflow-hidden rounded-3xl border border-[#C6A46C]/45 bg-[#120D0A] shadow-[0_30px_80px_rgba(0,0,0,0.85)] md:grid-cols-2">
          {/* Center Spine Crease Shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-8 -translate-x-1/2 bg-gradient-to-r from-black/55 via-transparent to-black/45 md:block"
          />

          {/* Left Static Folio Cover / Visual Index */}
          <div className="relative flex flex-col justify-between border-b border-[#C6A46C]/20 bg-gradient-to-br from-[#1F1711] via-[#140F0B] to-[#0D0A08] p-6 sm:p-8 md:border-r md:border-b-0">
            <div>
              <span className="font-mono text-[10px] tracking-[0.25em] text-[#E5CA9B] uppercase">
                {CHRONICLE_SPREADS[pageIndex].folio} · {CHRONICLE_SPREADS[pageIndex].year}
              </span>
              <h3 className="font-editorial mt-2 text-3xl leading-tight text-[#FFFFFF]">
                {CHRONICLE_SPREADS[pageIndex].title}
              </h3>
              <p className="mt-1 text-xs font-medium tracking-wider text-[#D1C5B6] uppercase">
                {CHRONICLE_SPREADS[pageIndex].subtitle}
              </p>
              <div className="my-4 h-px w-16 bg-[#C6A46C]/45" />
              <p className="text-sm leading-relaxed text-[#E7DDD0]">
                {CHRONICLE_SPREADS[pageIndex].body}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#C6A46C]/20 pt-4">
              <button
                type="button"
                onClick={flipPrev}
                disabled={pageIndex === 0}
                aria-label="Previous folio page"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#C6A46C]/35 px-4 py-2 text-[10px] font-semibold tracking-[0.18em] text-[#E5CA9B] uppercase transition-all hover:border-[#E5CA9B] hover:bg-[#C6A46C]/15 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prev Page</span>
              </button>

              <button
                type="button"
                onClick={flipNext}
                disabled={pageIndex === CHRONICLE_SPREADS.length - 1}
                aria-label="Next folio page"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#C6A46C] to-[#E5CA9B] px-4 py-2 text-[10px] font-semibold tracking-[0.18em] text-[#0B0A09] uppercase shadow-md transition-all hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <span>Flip Page</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Animated 3D Turning Leaves */}
          <div className="relative min-h-[280px] overflow-hidden bg-[#0E0B08]">
            {CHRONICLE_SPREADS.map((spread, idx) => {
              const flipped = idx < pageIndex;
              return (
                <div
                  key={spread.folio}
                  onClick={() => (idx === pageIndex ? flipNext() : flipPrev())}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (idx === pageIndex) flipNext();
                      else flipPrev();
                    }
                  }}
                  aria-label={`Book page ${spread.folio}: ${spread.title}`}
                  className="book-preserve-3d book-backface-hidden absolute inset-0 cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transformOrigin: 'left center',
                    transform: flipped ? 'rotateY(-180deg)' : 'rotateY(0deg)',
                    zIndex: flipped ? idx : CHRONICLE_SPREADS.length - idx,
                  }}
                >
                  <img
                    src={spread.photo}
                    alt={spread.caption}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/90 via-transparent to-[#0B0A09]/25"
                  />
                  <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between gap-3">
                    <div>
                      <span className="font-mono text-[10px] tracking-[0.22em] text-[#E5CA9B] uppercase">
                        {spread.folio}
                      </span>
                      <p className="mt-0.5 text-xs font-medium text-[#F6F2EA]">
                        {spread.caption}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#E5CA9B]/45 bg-[#0B0A09]/75 px-3 py-1 text-[9px] tracking-[0.18em] text-[#E5CA9B] uppercase backdrop-blur-md">
                      {idx < CHRONICLE_SPREADS.length - 1 ? 'Tap to Flip →' : 'Final Folio'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

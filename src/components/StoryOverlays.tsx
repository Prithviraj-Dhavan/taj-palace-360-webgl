import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { TOUR_SCENES, scrollToProgress, type ModalType, type TourScene } from '../data/tourData';

interface StoryOverlaysProps {
  progress: number;
  onOpenModal: (type: ModalType) => void;
}

function evaluateOverlayMotion(
  progress: number,
  scene: TourScene
): { opacity: number; y: number; active: boolean } {
  const span = Math.max(0.001, scene.end - scene.start);
  const local = (progress - scene.start) / span;

  if (scene.id === 'exterior') {
    if (local >= 0.95) return { opacity: 0, y: -18, active: false };
    if (local > 0.65) {
      const k = (local - 0.65) / 0.3;
      const smooth = k * k * (3 - 2 * k);
      return { opacity: 1 - smooth, y: -smooth * 18, active: 1 - smooth > 0.015 };
    }
    return { opacity: 1, y: 0, active: true };
  }

  if (local <= 0) return { opacity: 0, y: 24, active: false };

  if (scene.isFinale) {
    const t = Math.min(1, local / 0.36);
    const smooth = t * t * (3 - 2 * t);
    return { opacity: smooth, y: (1 - smooth) * 24, active: smooth > 0.02 };
  }

  if (local >= 1) return { opacity: 0, y: -18, active: false };

  let opacity = 1;
  let y = 0;
  if (local < 0.2) {
    const t = local / 0.2;
    const smooth = t * t * (3 - 2 * t);
    opacity = smooth;
    y = (1 - smooth) * 24;
  } else if (local > 0.78) {
    const t = (local - 0.78) / 0.22;
    const smooth = t * t * (3 - 2 * t);
    opacity = 1 - smooth;
    y = -smooth * 16;
  }

  return { opacity, y, active: opacity > 0.015 };
}

export function StoryOverlays({ progress, onOpenModal }: StoryOverlaysProps) {
  const scenes = TOUR_SCENES.filter((s) => Boolean(s.title));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {scenes.map((scene) => {
        const { opacity, y, active } = evaluateOverlayMotion(progress, scene);
        if (!active) return null;

        let containerAlign = 'items-center text-center justify-end pb-16 sm:pb-20';
        let scrimGradient =
          'linear-gradient(to top, rgba(11,10,9,0.34) 0%, rgba(11,10,9,0.12) 24%, rgba(11,10,9,0) 44%)';

        if (scene.is360) {
          containerAlign = 'items-start text-left justify-end pb-14 sm:pb-20 md:pl-14 lg:pl-20';
          scrimGradient =
            'radial-gradient(ellipse 46% 36% at 18% 92%, rgba(11,10,9,0.36) 0%, rgba(11,10,9,0.14) 48%, rgba(11,10,9,0) 85%)';
        } else if (scene.id === 'exterior') {
          containerAlign = 'items-start text-left justify-end pb-14 sm:pb-20 md:pl-14 lg:pl-20';
          scrimGradient =
            'radial-gradient(ellipse 48% 38% at 18% 92%, rgba(11,10,9,0.38) 0%, rgba(11,10,9,0.15) 48%, rgba(11,10,9,0) 85%)';
        } else if (scene.align === 'left') {
          containerAlign =
            'items-start text-left justify-end pb-16 sm:pb-24 md:justify-center md:pb-0 md:pl-16 lg:pl-24';
          scrimGradient =
            'linear-gradient(to right, rgba(11,10,9,0.36) 0%, rgba(11,10,9,0.14) 28%, rgba(11,10,9,0) 50%)';
        } else if (scene.align === 'right') {
          containerAlign =
            'items-end text-right justify-end pb-16 sm:pb-24 md:justify-center md:pb-0 md:pr-16 lg:pr-28';
          scrimGradient =
            'linear-gradient(to left, rgba(11,10,9,0.36) 0%, rgba(11,10,9,0.14) 28%, rgba(11,10,9,0) 50%)';
        } else if (scene.isFinale) {
          containerAlign = 'items-center text-center justify-center';
          scrimGradient =
            'radial-gradient(circle at 50% 50%, rgba(11,10,9,0.34) 0%, rgba(11,10,9,0.12) 32%, rgba(11,10,9,0) 54%)';
        }

        const isHero = scene.id === 'exterior';

        return (
          <div
            key={scene.id}
            className={`absolute inset-0 flex flex-col px-6 ${containerAlign}`}
            style={{
              opacity,
              transform: `translate3d(0, ${y.toFixed(1)}px, 0)`,
              willChange: 'transform, opacity',
            }}
          >
            {/* Seamless edge-less gradient scrim so floating text stays legible on bright photos */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10"
              style={{ background: scrimGradient }}
            />

            <div className={scene.is360 ? 'max-w-md' : 'max-w-2xl'}>
              {scene.eyebrow && (
                <div
                  className={`text-shadow-cinematic mb-3 flex items-center gap-3 text-[11px] font-semibold tracking-[0.3em] text-[#F2D8A7] uppercase sm:text-xs ${
                    scene.align === 'center' && !scene.is360 && !isHero
                      ? 'justify-center'
                      : scene.align === 'right' && !scene.is360
                        ? 'justify-end'
                        : 'justify-start'
                  }`}
                >
                  <span className="inline-block h-px w-6 bg-[#E5CA9B]" />
                  <span>{scene.eyebrow}</span>
                  {scene.align === 'center' && !scene.is360 && !isHero && (
                    <span className="inline-block h-px w-6 bg-[#E5CA9B]" />
                  )}
                </div>
              )}

              <h1
                className={`font-editorial text-shadow-cinematic font-normal tracking-[0.02em] text-[#FFFFFF] text-balance ${
                  scene.is360
                    ? 'text-3xl leading-[1.08] sm:text-4xl'
                    : 'text-4xl leading-[1.06] sm:text-5xl md:text-6xl lg:text-7xl'
                }`}
              >
                {scene.title}
              </h1>

              {scene.subtitle && (
                <p
                  className={`text-shadow-cinematic mt-3 font-normal leading-relaxed text-[#F6F2EA] text-pretty ${
                    scene.is360 ? 'text-sm sm:text-base' : 'max-w-xl text-sm sm:text-base md:text-lg'
                  } ${
                    scene.align === 'center' && !scene.is360 && !isHero
                      ? 'mx-auto'
                      : scene.align === 'right' && !scene.is360
                        ? 'ml-auto'
                        : ''
                  }`}
                >
                  {scene.subtitle}
                </p>
              )}

              {isHero && (
                <div
                  className={`mt-6 flex flex-wrap items-center gap-4 ${
                    opacity > 0.35 ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenModal('booking')}
                    className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#DFC394]/80 bg-gradient-to-r from-[#C6A46C] via-[#DFC394] to-[#C6A46C] px-7 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#0B0A09] uppercase shadow-[0_8px_30px_rgba(11,10,9,0.55)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_10px_34px_rgba(198,164,108,0.45)] whitespace-nowrap"
                  >
                    <span>Check Availability</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToProgress(0.21, 1.6)}
                    className="text-shadow-cinematic inline-flex cursor-pointer items-center gap-1.5 px-2 py-2 text-[10px] font-medium tracking-[0.22em] text-[#DFC394] uppercase transition-colors hover:text-[#FFFFFF] whitespace-nowrap"
                  >
                    <span>Scroll Tour</span>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {scene.infoType && (
                <div
                  className={`mt-7 flex flex-wrap items-center gap-3.5 ${
                    scene.align === 'center'
                      ? 'justify-center'
                      : scene.align === 'right'
                        ? 'justify-end'
                        : 'justify-start'
                  } ${opacity > 0.35 ? 'pointer-events-auto' : 'pointer-events-none'}`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenModal(scene.infoType!)}
                    className={`group inline-flex cursor-pointer items-center gap-2 rounded-full border px-6 py-3 text-[11px] font-semibold tracking-[0.22em] uppercase shadow-lg transition-all duration-300 whitespace-nowrap ${
                      scene.isFinale
                        ? 'border-[#DFC394]/80 bg-gradient-to-r from-[#C6A46C] via-[#DFC394] to-[#C6A46C] text-[#0B0A09] hover:scale-[1.03]'
                        : 'border-[#F6F2EA]/35 bg-[#0B0A09]/55 text-[#F6F2EA] backdrop-blur-md hover:border-[#C6A46C] hover:bg-[#C6A46C] hover:text-[#0B0A09]'
                    }`}
                  >
                    <span>{scene.ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {scene.secondaryInfoType && (
                    <button
                      type="button"
                      onClick={() => onOpenModal(scene.secondaryInfoType!)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F6F2EA]/35 bg-[#0B0A09]/55 px-6 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#F6F2EA] uppercase shadow-lg backdrop-blur-md transition-all duration-300 hover:border-[#C6A46C] hover:bg-[#C6A46C] hover:text-[#0B0A09] whitespace-nowrap"
                    >
                      <span>{scene.secondaryCtaLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

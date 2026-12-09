import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { ASSETS, TOUR_SCENES, scrollToProgress, type ModalType, type TourScene } from '../data/tourData';

interface StoryOverlaysProps {
  progress: number;
  onOpenModal: (type: ModalType) => void;
}

interface ShatterBurst {
  id: number;
  originX: number;
  originY: number;
  photo: string;
}

const SCENE_SHATTER_PHOTO: Record<string, string> = {
  exterior: ASSETS.heroExterior,
  'apollo-360': ASSETS.waterfrontPanorama,
  entrance: ASSETS.entranceHorses,
  'staircase-360': ASSETS.lobbyLounge,
  suites: ASSETS.nightJharokha,
  dining: ASSETS.gardenDining,
  finale: ASSETS.nightFacade,
};

// 20 jagged triangulated/polygonal shards tiling 100% of the viewport cleanly
const FULLSCREEN_GLASS_SHARDS = [
  { id: 1, clip: 'polygon(0% 0%, 31% 0%, 19% 29%, 0% 24%)', cx: 12, cy: 13, rx: 42, ry: -55, rz: -48, delay: 0.0 },
  { id: 2, clip: 'polygon(31% 0%, 58% 0%, 49% 22%, 19% 29%)', cx: 38, cy: 12, rx: -36, ry: 44, rz: 32, delay: 0.02 },
  { id: 3, clip: 'polygon(58% 0%, 81% 0%, 69% 27%, 49% 22%)', cx: 64, cy: 12, rx: 48, ry: 38, rz: -36, delay: 0.01 },
  { id: 4, clip: 'polygon(81% 0%, 100% 0%, 100% 28%, 69% 27%)', cx: 88, cy: 14, rx: -50, ry: -42, rz: 54, delay: 0.03 },

  { id: 5, clip: 'polygon(0% 24%, 19% 29%, 28% 51%, 0% 47%)', cx: 12, cy: 37, rx: -38, ry: 52, rz: 42, delay: 0.01 },
  { id: 6, clip: 'polygon(19% 29%, 49% 22%, 42% 49%, 28% 51%)', cx: 35, cy: 38, rx: 52, ry: -46, rz: -38, delay: 0.0 },
  { id: 7, clip: 'polygon(49% 22%, 69% 27%, 63% 53%, 42% 49%)', cx: 56, cy: 38, rx: -44, ry: 58, rz: 46, delay: 0.02 },
  { id: 8, clip: 'polygon(69% 27%, 100% 28%, 84% 50%, 63% 53%)', cx: 81, cy: 39, rx: 36, ry: -52, rz: -52, delay: 0.01 },
  { id: 9, clip: 'polygon(100% 28%, 100% 56%, 84% 50%)', cx: 95, cy: 45, rx: -54, ry: 40, rz: 62, delay: 0.04 },

  { id: 10, clip: 'polygon(0% 47%, 28% 51%, 17% 75%, 0% 71%)', cx: 11, cy: 61, rx: 46, ry: 48, rz: -44, delay: 0.02 },
  { id: 11, clip: 'polygon(28% 51%, 42% 49%, 51% 74%, 17% 75%)', cx: 35, cy: 62, rx: -48, ry: -56, rz: 36, delay: 0.0 },
  { id: 12, clip: 'polygon(42% 49%, 63% 53%, 57% 78%, 51% 74%)', cx: 53, cy: 63, rx: 58, ry: 42, rz: -40, delay: 0.01 },
  { id: 13, clip: 'polygon(63% 53%, 84% 50%, 79% 76%, 57% 78%)', cx: 71, cy: 64, rx: -42, ry: 50, rz: 48, delay: 0.02 },
  { id: 14, clip: 'polygon(84% 50%, 100% 56%, 100% 79%, 79% 76%)', cx: 91, cy: 65, rx: 44, ry: -58, rz: -58, delay: 0.03 },

  { id: 15, clip: 'polygon(0% 71%, 17% 75%, 26% 100%, 0% 100%)', cx: 11, cy: 87, rx: -52, ry: -44, rz: 50, delay: 0.02 },
  { id: 16, clip: 'polygon(17% 75%, 51% 74%, 44% 100%, 26% 100%)', cx: 34, cy: 87, rx: 40, ry: 56, rz: -34, delay: 0.01 },
  { id: 17, clip: 'polygon(51% 74%, 57% 78%, 67% 100%, 44% 100%)', cx: 55, cy: 88, rx: -46, ry: -48, rz: 44, delay: 0.03 },
  { id: 18, clip: 'polygon(57% 78%, 79% 76%, 85% 100%, 67% 100%)', cx: 72, cy: 88, rx: 52, ry: 42, rz: -42, delay: 0.02 },
  { id: 19, clip: 'polygon(79% 76%, 100% 79%, 100% 100%, 85% 100%)', cx: 91, cy: 89, rx: -56, ry: -52, rz: 58, delay: 0.04 },
  { id: 20, clip: 'polygon(28% 51%, 51% 74%, 42% 49%)', cx: 40, cy: 58, rx: 60, ry: 60, rz: -68, delay: 0.0 },
];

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
  const [followOffset, setFollowOffset] = useState({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  const [shatterBurst, setShatterBurst] = useState<ShatterBurst | null>(null);
  const burstIdRef = useRef(1);

  // Follow Text: subtle cursor-reactive 3D kinetic typography glide
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const onMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      targetRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let rafId = 0;
    const loop = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.09;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.09;
      const nx = Number(currentRef.current.x.toFixed(3));
      const ny = Number(currentRef.current.y.toFixed(3));
      setFollowOffset((prev) =>
        Math.abs(prev.x - nx) > 0.002 || Math.abs(prev.y - ny) > 0.002
          ? { x: nx, y: ny }
          : prev
      );
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  // Shatter the full viewport into 20 scattering 3D glass shards from the clicked Explore button
  const handleShatterOpenModal = (
    e: React.MouseEvent<HTMLButtonElement>,
    targetModal: ModalType,
    sceneId: string
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const originX = ((rect.left + rect.width * 0.5) / vw) * 100;
    const originY = ((rect.top + rect.height * 0.5) / vh) * 100;
    const photo = SCENE_SHATTER_PHOTO[sceneId] ?? ASSETS.gardenDining;

    const id = burstIdRef.current++;
    setShatterBurst({ id, originX, originY, photo });
    window.setTimeout(() => {
      onOpenModal(targetModal);
    }, 520);
    window.setTimeout(() => {
      setShatterBurst((prev) => (prev?.id === id ? null : prev));
    }, 1250);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Full-Screen 3D Scattering Glass Shatter */}
      {shatterBurst && (
        <div
          key={shatterBurst.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
          style={{ perspective: '950px' }}
        >
          {/* Dark fracture void opening up behind the scattering shards */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.88, 0.72, 0] }}
            transition={{ duration: 1.05, times: [0, 0.14, 0.65, 1] }}
            className="absolute inset-0 bg-[#070605]"
          />

          {/* Quick specular impact flash at the clicked button */}
          <motion.div
            initial={{ opacity: 0.9, scale: 0.1 }}
            animate={{ opacity: 0, scale: 1.8 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle 220px at ${shatterBurst.originX}% ${shatterBurst.originY}%, rgba(255, 248, 232, 0.85) 0%, rgba(229, 202, 155, 0.35) 40%, transparent 72%)`,
            }}
          />

          {FULLSCREEN_GLASS_SHARDS.map((shard) => {
            const dx = shard.cx - shatterBurst.originX;
            const dy = shard.cy - shatterBurst.originY;
            const dist = Math.max(10, Math.hypot(dx, dy));
            const speed = 340 + (shard.id % 5) * 95;
            const tx = (dx / dist) * speed + (shard.id % 2 === 0 ? 40 : -40);
            const ty = (dy / dist) * speed + 240;

            return (
              <motion.div
                key={shard.id}
                initial={{
                  x: 0,
                  y: 0,
                  z: 0,
                  rotateX: 0,
                  rotateY: 0,
                  rotateZ: 0,
                  scale: 1,
                  opacity: 1,
                }}
                animate={{
                  x: tx,
                  y: ty,
                  z: (shard.id % 3) * 80 - 60,
                  rotateX: shard.rx,
                  rotateY: shard.ry,
                  rotateZ: shard.rz,
                  scale: 0.78,
                  opacity: 0,
                }}
                transition={{
                  duration: 1.05,
                  delay: shard.delay,
                  ease: [0.18, 0.92, 0.28, 1],
                }}
                className="absolute inset-0"
                style={{
                  clipPath: shard.clip,
                  transformOrigin: `${shard.cx}% ${shard.cy}%`,
                  transformStyle: 'preserve-3d',
                  filter: 'drop-shadow(0 16px 26px rgba(0, 0, 0, 0.85))',
                }}
              >
                {/* Exact captured scene photograph inside each flying shard */}
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url(${shatterBurst.photo})` }}
                />
                {/* Glossy beveled glass highlight glaze */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(132deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 38%, rgba(229,202,155,0.22) 100%)',
                    boxShadow: 'inset 0 0 0 1.5px rgba(255, 248, 232, 0.78)',
                  }}
                />
              </motion.div>
            );
          })}
        </div>
      )}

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
        const tiltX = (-followOffset.y * (scene.is360 ? 2.5 : 4.5)).toFixed(2);
        const tiltY = (followOffset.x * (scene.is360 ? 3.0 : 5.5)).toFixed(2);
        const driftX = (followOffset.x * (scene.is360 ? 5 : 11)).toFixed(1);
        const driftY = (followOffset.y * (scene.is360 ? 4 : 8)).toFixed(1);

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
            {/* Subtle edge-less gradient scrim behind floating text */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10"
              style={{ background: scrimGradient }}
            />

            <div
              className={scene.is360 ? 'max-w-md' : 'max-w-2xl'}
              style={{
                transform: `perspective(1100px) translate3d(${driftX}px, ${driftY}px, 0) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
                transition: 'transform 60ms linear',
              }}
            >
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
                style={{
                  textShadow: `${(-followOffset.x * 8).toFixed(1)}px ${(-followOffset.y * 6).toFixed(
                    1
                  )}px 28px rgba(229, 202, 155, 0.25), 0 4px 18px rgba(0,0,0,0.85)`,
                }}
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
                    onClick={(e) => handleShatterOpenModal(e, 'booking', scene.id)}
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
                    onClick={(e) => handleShatterOpenModal(e, scene.infoType!, scene.id)}
                    className={`group inline-flex cursor-pointer items-center gap-2 rounded-full border px-6 py-3 text-[11px] font-semibold tracking-[0.22em] uppercase shadow-lg transition-all duration-300 whitespace-nowrap ${
                      scene.isFinale
                        ? 'border-[#DFC394]/80 bg-gradient-to-r from-[#C6A46C] via-[#DFC394] to-[#C6A46C] text-[#0B0A09] hover:scale-[1.03]'
                        : 'liquid-glass text-[#F6F2EA] hover:border-[#E5CA9B] hover:text-[#E5CA9B]'
                    }`}
                  >
                    <span>{scene.ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {scene.secondaryInfoType && (
                    <button
                      type="button"
                      onClick={(e) => handleShatterOpenModal(e, scene.secondaryInfoType!, scene.id)}
                      className="liquid-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#F6F2EA] uppercase shadow-lg transition-all duration-300 hover:border-[#E5CA9B] hover:text-[#E5CA9B] whitespace-nowrap"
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

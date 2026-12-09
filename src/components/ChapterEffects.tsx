import { useEffect, useRef, useState } from 'react';
import { ASSETS, type TourScene } from '../data/tourData';

interface ChapterEffectsProps {
  progress: number;
  activeScene: TourScene;
  flashlightEnabled: boolean;
}

interface TrailPhoto {
  id: number;
  x: number;
  y: number;
  rot: number;
  src: string;
  label: string;
}

interface WaterRing {
  id: number;
  x: number;
  y: number;
}

const TRAIL_GALLERY = [
  { src: ASSETS.nightJharokha, label: 'The Tata Suite' },
  { src: ASSETS.lobbyLounge, label: 'Palace Lounge' },
  { src: ASSETS.facadeArches, label: '1903 Seafront Bays' },
  { src: ASSETS.lobbyCorridor, label: 'Carved Galleries' },
  { src: ASSETS.poolCourtyard, label: 'Courtyard Oasis' },
];

/**
 * Orchestrates bespoke visual effects per chapter:
 * - Pour Scroll: Velocity-responsive molten gold scroll stream
 * - Sunset Scroll: Scroll-driven golden-hour atmospheric radiance
 * - Pond Ripple: Expanding water rings synced to clicks in 360° Exterior & Finale
 * - Finale Torch Spotlight: Cursor-tracking warm museum beam across the Finale night facade
 * - Silk Page: Soft liquid-satin champagne veil billowing gently in Entrance (no harsh lines)
 * - Photo Trail: Floating archival suite postcards tracking pointer in Suites
 */
export function ChapterEffects({
  progress,
  activeScene,
  flashlightEnabled,
}: ChapterEffectsProps) {
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const lastProgressRef = useRef(progress);
  const velocityTimerRef = useRef<number | null>(null);

  const [trailPhotos, setTrailPhotos] = useState<TrailPhoto[]>([]);
  const trailPosRef = useRef({ x: -999, y: -999, index: 0, id: 1 });

  const [waterRings, setWaterRings] = useState<WaterRing[]>([]);
  const ringIdRef = useRef(1);

  const [torchPos, setTorchPos] = useState({ x: 50, y: 45 });
  const silkCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pour Scroll: instantaneous scroll speed
  useEffect(() => {
    const delta = Math.abs(progress - lastProgressRef.current);
    lastProgressRef.current = progress;
    if (delta > 0.0002) {
      setScrollVelocity(Math.min(1, delta * 95));
      if (velocityTimerRef.current !== null) {
        window.clearTimeout(velocityTimerRef.current);
      }
      velocityTimerRef.current = window.setTimeout(() => {
        setScrollVelocity(0);
      }, 160);
    }
  }, [progress]);

  // Pond / Harbour Ripple visual pulse in 360° Exterior & Finale last page
  useEffect(() => {
    const rippleAllowed = activeScene.id === 'apollo-360' || activeScene.id === 'finale';
    if (!rippleAllowed) {
      setWaterRings([]);
      return;
    }

    const onPointerUp = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, input, [role="dialog"]')) return;
      const id = ringIdRef.current++;
      setWaterRings((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setWaterRings((prev) => prev.filter((r) => r.id !== id));
      }, 1250);
    };

    window.addEventListener('pointerup', onPointerUp, { passive: true });
    return () => window.removeEventListener('pointerup', onPointerUp);
  }, [activeScene.id]);

  // Finale Last Page Torch cursor tracking
  useEffect(() => {
    if (activeScene.id !== 'finale' || !flashlightEnabled) return;
    const onMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      setTorchPos({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [activeScene.id, flashlightEnabled]);

  // Silk Page: soft translucent champagne-gold satin veil folds during Entrance (no wireframe lines)
  useEffect(() => {
    if (activeScene.id !== 'entrance') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = silkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let pointerX = window.innerWidth * 0.5;
    let pointerY = window.innerHeight * 0.5;

    const onResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'screen';
      const nx = pointerX / Math.max(1, w) - 0.5;
      const ny = pointerY / Math.max(1, h) - 0.5;

      // Draw 3 wide, flowing silk drapery veils sweeping softly along the lower & side borders
      for (let s = 0; s < 3; s += 1) {
        const yBase = h * (0.72 + s * 0.085);
        const phase = t * (0.85 + s * 0.15) + s * 1.4;
        const sway = nx * (35 + s * 14);
        const lift = ny * (26 + s * 8);

        ctx.beginPath();
        ctx.moveTo(-40, h + 40);
        ctx.lineTo(-40, yBase + Math.sin(phase) * 28);

        ctx.bezierCurveTo(
          w * 0.28 + sway,
          yBase - 65 + Math.cos(phase * 0.9) * 24 + lift,
          w * 0.68 - sway * 0.7,
          yBase + 45 + Math.sin(phase * 1.1) * 22 - lift * 0.5,
          w + 40,
          yBase - 18 + Math.cos(phase) * 26
        );

        ctx.lineTo(w + 40, h + 40);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, yBase - 80, w, h);
        grad.addColorStop(0, `rgba(229, 202, 155, ${0.035 + s * 0.015})`);
        grad.addColorStop(0.5, `rgba(255, 240, 206, ${0.075 - s * 0.01})`);
        grad.addColorStop(1, 'rgba(198, 164, 108, 0.015)');
        ctx.fillStyle = grad;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [activeScene.id]);

  // Photo Trail: spawn floating archival suite postcards in Suites chapter
  useEffect(() => {
    if (activeScene.id !== 'suites') {
      setTrailPhotos([]);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const onMove = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, [role="dialog"]')) return;
      const dist = Math.hypot(
        e.clientX - trailPosRef.current.x,
        e.clientY - trailPosRef.current.y
      );
      if (dist < 88) return;

      trailPosRef.current.x = e.clientX;
      trailPosRef.current.y = e.clientY;
      const item = TRAIL_GALLERY[trailPosRef.current.index % TRAIL_GALLERY.length];
      trailPosRef.current.index += 1;
      const id = trailPosRef.current.id++;
      const rot = ((id % 5) - 2) * 3.5;

      setTrailPhotos((prev) => [
        ...prev.slice(-5),
        { id, x: e.clientX, y: e.clientY, rot, src: item.src, label: item.label },
      ]);

      window.setTimeout(() => {
        setTrailPhotos((prev) => prev.filter((p) => p.id !== id));
      }, 950);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [activeScene.id]);

  // Sunset Scroll warm golden-hour positioning across scroll progress
  const sunX = 18 + progress * 64;
  const sunY = 14 + Math.sin(progress * Math.PI) * 26;
  const sunWarmth =
    progress < 0.35 ? 0.12 : progress < 0.78 ? 0.16 + (progress - 0.35) * 0.25 : 0.22;

  return (
    <>
      {/* Sunset Scroll: additive golden-hour solar sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[16] transition-opacity duration-300"
        style={{
          mixBlendMode: 'screen',
          background: `radial-gradient(circle 58vw at ${sunX.toFixed(1)}% ${sunY.toFixed(
            1
          )}%, rgba(255, 198, 128, ${sunWarmth.toFixed(
            3
          )}) 0%, rgba(229, 146, 86, ${(sunWarmth * 0.45).toFixed(3)}) 38%, rgba(0, 0, 0, 0) 75%)`,
        }}
      />

      {/* Finale Torch Spotlight overlay across the Night Harbour facade */}
      {activeScene.id === 'finale' && flashlightEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[19] transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle 250px at ${torchPos.x.toFixed(1)}% ${torchPos.y.toFixed(
              1
            )}%, rgba(255, 240, 200, 0.20) 0%, rgba(229, 202, 155, 0.08) 38%, rgba(8, 6, 5, 0.78) 76%)`,
          }}
        />
      )}

      {/* Pour Scroll: molten champagne-gold vertical stream along the left edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-24 bottom-24 left-3 z-20 hidden w-1 sm:block"
      >
        <div className="relative h-full w-px bg-[#E5CA9B]/15">
          <div
            className="w-[2px] -translate-x-[0.5px] rounded-full bg-gradient-to-b from-[#FFF3D6]/20 via-[#E5CA9B] to-[#FFF3D6]"
            style={{
              height: `${Math.max(4, progress * 100).toFixed(2)}%`,
              boxShadow: `0 0 ${10 + scrollVelocity * 16}px rgba(229, 202, 155, ${
                0.45 + scrollVelocity * 0.45
              })`,
            }}
          />
          <span
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFF3D6]"
            style={{
              top: `${(progress * 100).toFixed(2)}%`,
              width: `${4 + scrollVelocity * 2}px`,
              height: `${6 + scrollVelocity * 22}px`,
              boxShadow: '0 0 14px rgba(255, 243, 214, 0.9)',
              transition: 'height 120ms ease-out',
            }}
          />
        </div>
      </div>

      {/* Pond / Harbour Ripple rings synced with clicks in 360° Exterior & Finale */}
      {waterRings.map((ring) => (
        <span
          key={ring.id}
          aria-hidden="true"
          className="pointer-events-none fixed z-[21] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFF3D6]/65 animate-[ping_1.2s_cubic-bezier(0,0,0.2,1)_forwards]"
          style={{
            left: ring.x,
            top: ring.y,
            width: 84,
            height: 84,
            boxShadow: '0 0 24px rgba(229, 202, 155, 0.35)',
          }}
        />
      ))}

      {/* Silk Page: flowing translucent satin drapery folds in Entrance */}
      {activeScene.id === 'entrance' && (
        <canvas
          ref={silkCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[18]"
        />
      )}

      {/* Photo Trail: archival suite postcards gliding along cursor in Suites */}
      {activeScene.id === 'suites' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[19] overflow-hidden"
        >
          {trailPhotos.map((item) => (
            <div
              key={item.id}
              className="absolute w-36 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-[#E5CA9B]/60 bg-[#120D0A]/90 p-1 shadow-[0_18px_42px_rgba(0,0,0,0.65)] transition-all duration-700"
              style={{
                left: item.x,
                top: item.y,
                transform: `translate(-50%, -50%) rotate(${item.rot}deg)`,
              }}
            >
              <img
                src={item.src}
                alt=""
                className="h-24 w-full rounded-lg object-cover"
              />
              <div className="px-1.5 py-1 text-center font-mono text-[8px] tracking-[0.18em] text-[#E5CA9B] uppercase">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

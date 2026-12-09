import { useEffect, useState } from 'react';
import { ArrowUpRight, Flashlight, Sun, Moon, X } from 'lucide-react';
import {
  PANO_HOTSPOTS,
  PHOTO_LAYERS,
  scrollToProgress,
  type ModalType,
} from '../data/tourData';
import { useTajWebGL, type ScrollStateRef } from '../hooks/useTajWebGL';

interface Taj3DStageProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  webglSupported: boolean;
  activeSceneId: string;
  flashlightEnabled: boolean;
  onToggleFlashlight: () => void;
  onSceneReady: () => void;
  onOpenModal: (type: ModalType) => void;
  onOpenConcierge: (initialPrompt?: string) => void;
}

export function Taj3DStage({
  scrollStateRef,
  webglSupported,
  activeSceneId,
  flashlightEnabled,
  onToggleFlashlight,
  onSceneReady,
  onOpenModal,
  onOpenConcierge,
}: Taj3DStageProps) {
  const [eraMix, setEraMix] = useState<number>(0);
  const [showPerf] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('perf') === '1';
  });

  const {
    mountRef,
    photoDivRefs,
    hotspotElRefs,
    isInteractive360,
    visibleHotspotGroup,
    openHotspotId,
    setOpenHotspotId,
    isDragging,
    perfMetrics,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleHotspotAction,
    orbitBy,
    zoomBy,
    resetLook,
  } = useTajWebGL({
    webglSupported,
    scrollStateRef,
    eraMix,
    flashlightEnabled,
    onSceneReady,
  });

  const showTorchButton = isInteractive360 || activeSceneId === 'finale';

  // Turn off torch automatically if leaving supported scenes
  useEffect(() => {
    if (!showTorchButton && flashlightEnabled) {
      onToggleFlashlight();
    }
  }, [showTorchButton, flashlightEnabled, onToggleFlashlight]);

  // Keyboard 360° navigation (Arrow keys / WASD, +/- zoom, R reset)
  useEffect(() => {
    if (!isInteractive360) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          orbitBy(-0.18, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          orbitBy(0.18, 0);
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          orbitBy(0, 0.12);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          orbitBy(0, -0.12);
          break;
        case '+':
        case '=':
          e.preventDefault();
          zoomBy(-6);
          break;
        case '-':
        case '_':
          e.preventDefault();
          zoomBy(6);
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          resetLook();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInteractive360, orbitBy, zoomBy, resetLook]);

  if (!webglSupported) {
    return (
      <div className="min-h-screen bg-[#0B0A09] text-[#F6F2EA]">
        {PHOTO_LAYERS.map((layer) => (
          <div key={layer.id} className="relative h-screen w-full overflow-hidden">
            <img src={layer.src} alt={layer.alt} className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  const activeHotspots = visibleHotspotGroup ? PANO_HOTSPOTS[visibleHotspotGroup] : [];

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative h-full w-full overflow-hidden bg-[#0B0A09] ${
        isInteractive360
          ? isDragging
            ? 'cursor-grabbing select-none'
            : 'cursor-grab select-none'
          : ''
      }`}
    >
      {/* Background Photographic Layers */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {PHOTO_LAYERS.map((layer, index) => (
          <div
            key={layer.id}
            ref={(el) => {
              photoDivRefs.current[layer.id] = el;
            }}
            className="absolute inset-0"
            style={{
              opacity: index === 0 ? 1 : 0,
              visibility: index === 0 ? 'visible' : 'hidden',
              transform: index === 0 ? 'translate3d(0%, 0%, 0) scale(1)' : 'scale(1.03)',
            }}
          >
            <img
              src={layer.src}
              alt={layer.alt}
              decoding="sync"
              fetchPriority={layer.priority ? 'high' : 'auto'}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* Dedicated Isolated Three.js WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 z-10" />

      {/* 3D Projected Hotspot Pins */}
      {visibleHotspotGroup && (
        <div className="pointer-events-none absolute inset-0 z-[25] overflow-hidden">
          {activeHotspots.map((hotspot) => {
            const isOpen = openHotspotId === hotspot.id;
            return (
              <div
                key={hotspot.id}
                ref={(el) => {
                  hotspotElRefs.current[hotspot.id] = el;
                }}
                style={{ opacity: 0, left: 0, top: 0 }}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute flex flex-col items-center select-none"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenHotspotId((prev) => (prev === hotspot.id ? null : hotspot.id));
                  }}
                  aria-expanded={isOpen}
                  aria-label={hotspot.title}
                  className="group flex cursor-pointer flex-col items-center focus-visible:outline-none"
                >
                  <span
                    className={`relative flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-[#E5CA9B] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#0B0A09] ${
                      isOpen
                        ? 'border-[#FFF3D6] bg-gradient-to-br from-[#E5CA9B] via-[#C6A46C] to-[#9E7B43] shadow-[0_0_28px_rgba(229,202,155,0.75)]'
                        : 'border-[#E5CA9B]/80 bg-[#0B0A09]/55 shadow-[0_0_24px_rgba(198,164,108,0.45)] group-hover:border-[#FFF3D6] group-hover:shadow-[0_0_32px_rgba(229,202,155,0.8)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -inset-1.5 rounded-full border transition-all duration-500 ${
                        isOpen
                          ? 'scale-105 border-[#E5CA9B]/60'
                          : 'border-[#E5CA9B]/30 group-hover:scale-110 group-hover:border-[#E5CA9B]/70'
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rotate-45 transition-all duration-500 group-hover:rotate-[135deg] ${
                        isOpen
                          ? 'bg-[#0B0A09] shadow-none'
                          : 'bg-gradient-to-br from-[#FFF3D6] via-[#E5CA9B] to-[#C6A46C] shadow-[0_0_10px_rgba(255,243,214,0.85)]'
                      }`}
                    />
                  </span>

                  <span
                    aria-hidden="true"
                    className={`block w-px transition-all duration-300 ${
                      isOpen
                        ? 'h-3 bg-gradient-to-b from-[#E5CA9B] to-[#E5CA9B]/35'
                        : 'h-3.5 bg-gradient-to-b from-[#E5CA9B]/85 to-[#E5CA9B]/20 group-hover:h-4 group-hover:from-[#FFF3D6]'
                    }`}
                  />

                  {!isOpen && (
                    <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#E5CA9B]/45 bg-gradient-to-r from-[#14100C]/80 via-[#1D1610]/75 to-[#14100C]/80 px-4 py-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#FFFFFF] uppercase shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,243,214,0.2)] backdrop-blur-xl transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#E5CA9B] group-hover:shadow-[0_14px_34px_rgba(198,164,108,0.28)]">
                      <span className="h-1.5 w-1.5 rotate-45 bg-[#E5CA9B]" aria-hidden="true" />
                      <span>{hotspot.title}</span>
                      <ArrowUpRight
                        className="h-3 w-3 text-[#E5CA9B] opacity-75 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </button>

                {isOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-80 overflow-hidden rounded-2xl border border-[#E5CA9B]/45 bg-gradient-to-b from-[#1C1510]/95 via-[#130E0A]/96 to-[#0B0A09]/98 p-5 text-left text-[#F6F2EA] shadow-[0_28px_72px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,243,214,0.16)] backdrop-blur-2xl"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[9px] font-semibold tracking-[0.28em] text-[#E5CA9B] uppercase">
                          Palace Landmark
                        </span>
                        <h4 className="font-editorial mt-0.5 text-2xl leading-snug text-[#FFFFFF]">
                          {hotspot.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenHotspotId(null)}
                        aria-label="Close landmark info"
                        className="cursor-pointer rounded-full border border-[#C6A46C]/30 bg-[#F6F2EA]/5 p-1.5 text-[#F6F2EA] transition-all duration-300 hover:border-[#E5CA9B] hover:bg-[#C6A46C] hover:text-[#0B0A09] hover:rotate-90"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#E7DDD0]">
                      {hotspot.detail}
                    </p>

                    <div className="mt-3 rounded-xl border border-[#C6A46C]/25 bg-[#0B0A09]/70 px-3 py-2.5 text-[11px] leading-snug text-[#D1C5B6]">
                      <p>
                        For more info about this monument, ask{' '}
                        <span className="font-semibold text-[#E5CA9B]">Taj AI Bot</span>.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenHotspotId(null);
                          onOpenConcierge(`Tell me more about ${hotspot.title}`);
                        }}
                        className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#E5CA9B] uppercase transition-colors hover:text-[#FFF3D6]"
                      >
                        <span aria-hidden="true">🤖</span>
                        <span>Ask Taj AI Bot</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    {hotspot.actionLabel && (
                      <button
                        type="button"
                        onClick={() => handleHotspotAction(hotspot, onOpenModal, scrollToProgress)}
                        className="group/cta mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E5CA9B]/80 bg-gradient-to-r from-[#C6A46C] via-[#E5CA9B] to-[#C6A46C] px-4 py-2.5 text-[10px] font-semibold tracking-[0.22em] text-[#0B0A09] uppercase shadow-[0_8px_24px_rgba(198,164,108,0.32)] transition-all duration-300 hover:scale-[1.02]"
                      >
                        <span>{hotspot.actionLabel}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Minimal Bottom-Right Shader Era, Flashlight Torch & Taj AI Bot Cluster */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed right-5 bottom-5 z-30 flex items-center gap-2.5"
      >
        {showTorchButton && (
          <button
            type="button"
            onClick={onToggleFlashlight}
            aria-pressed={flashlightEnabled}
            aria-label={
              flashlightEnabled ? 'Disable flashlight spotlight' : 'Enable flashlight spotlight'
            }
            className={`liquid-glass inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[10px] font-semibold tracking-[0.18em] uppercase transition-all ${
              flashlightEnabled
                ? 'border-[#E5CA9B] text-[#E5CA9B] shadow-[0_0_24px_rgba(229,202,155,0.38)]'
                : 'text-[#F6F2EA] hover:text-[#E5CA9B]'
            }`}
          >
            <Flashlight className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
            <span className="hidden sm:inline">Torch</span>
          </button>
        )}

        {isInteractive360 && (
          <button
            type="button"
            onClick={() => setEraMix((m) => (m > 0.5 ? 0 : 1))}
            aria-pressed={eraMix > 0.5}
            aria-label={
              eraMix > 0.5
                ? 'Switch shader lighting to sunlit heritage'
                : 'Switch shader lighting to 1903 twilight lanterns'
            }
            className="liquid-glass inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[10px] font-semibold tracking-[0.18em] text-[#F6F2EA] uppercase transition-all hover:text-[#E5CA9B]"
          >
            {eraMix > 0.5 ? (
              <>
                <Moon className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                <span className="hidden sm:inline">Lanterns</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[#E5CA9B]" aria-hidden="true" />
                <span className="hidden sm:inline">Daylight</span>
              </>
            )}
          </button>
        )}

        {/* Creative Glass-Brass Taj AI Bot Trigger */}
        <button
          type="button"
          onClick={() => onOpenConcierge()}
          aria-label="Open Taj AI Bot"
          className="group relative inline-flex h-11 cursor-pointer items-center gap-2.5 overflow-hidden rounded-full border border-[#E5CA9B]/75 bg-gradient-to-r from-[#1A130D]/95 via-[#281D13]/95 to-[#1A130D]/95 pr-4.5 pl-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#FFF3D6] uppercase shadow-[0_10px_34px_rgba(0,0,0,0.65),0_0_22px_rgba(198,164,108,0.28)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.04] hover:border-[#FFF3D6] hover:shadow-[0_12px_38px_rgba(229,202,155,0.45)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#FFF3D6]/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#E5CA9B]/80 bg-gradient-to-br from-[#E5CA9B] via-[#C6A46C] to-[#9E7B43] shadow-[inset_0_1px_2px_rgba(255,255,255,0.5)]">
            <span aria-hidden="true" className="text-sm leading-none transition-transform duration-300 group-hover:scale-110">
              🤖
            </span>
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#1A130D] bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
            />
          </span>
          <span className="relative hidden sm:inline">Taj AI Bot</span>
        </button>
      </div>

      {/* Optional ?perf=1 WebGL Telemetry */}
      {showPerf && (
        <div
          aria-live="off"
          className="pointer-events-none fixed bottom-5 left-5 z-30 rounded-full border border-[#C6A46C]/40 bg-[#0B0A09]/85 px-3 py-1 font-mono text-[10px] text-[#E5CA9B] backdrop-blur-md"
        >
          {perfMetrics.fps} FPS · {perfMetrics.drawCalls} DRAW · DPR {perfMetrics.dpr}
        </div>
      )}
    </div>
  );
}

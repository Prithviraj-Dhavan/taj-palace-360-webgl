import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getActiveScene, type ModalType, type TourScene } from './data/tourData';
import { Preloader } from './components/Preloader';
import { Taj3DStage } from './components/Taj3DStage';
import { type ScrollStateRef } from './hooks/useTajWebGL';
import { StoryOverlays } from './components/StoryOverlays';
import { TourChrome } from './components/TourChrome';

const HeritageModal = lazy(() =>
  import('./components/HeritageModal').then((m) => ({ default: m.HeritageModal }))
);
const ConciergeDrawer = lazy(() =>
  import('./components/ConciergeDrawer').then((m) => ({ default: m.ConciergeDrawer }))
);

gsap.registerPlugin(ScrollTrigger);

function checkWebglSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function App() {
  const triggerRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const scrollStateRef = useRef<ScrollStateRef>({ targetProgress: 0, currentProgress: 0 });

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [webglSupported] = useState(() => checkWebglSupport());
  const [sceneReady, setSceneReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeScene, setActiveScene] = useState<TourScene>(() => getActiveScene(0));
  const [modalType, setModalType] = useState<ModalType | null>(null);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [hasOpenedConcierge, setHasOpenedConcierge] = useState(false);

  const openConcierge = useCallback(() => {
    setHasOpenedConcierge(() => true);
    setConciergeOpen(true);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!webglSupported || !triggerRef.current || !pinRef.current) return;

    let rafId: number | null = null;
    let latestProgress = 0;

    const tween = gsap.to(
      { progress: 0 },
      {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: triggerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.15,
          pin: pinRef.current,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            scrollStateRef.current.targetProgress = self.progress;
            latestProgress = self.progress;
            if (rafId === null) {
              rafId = window.requestAnimationFrame(() => {
                rafId = null;
                setProgress(latestProgress);
                const nextScene = getActiveScene(latestProgress);
                setActiveScene((prev) => (prev.id === nextScene.id ? prev : nextScene));
              });
            }
          },
        },
      }
    );

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [webglSupported]);

  return (
    <div className="relative bg-[#0B0A09] text-[#F6F2EA]">
      {webglSupported && <Preloader isReady={sceneReady} />}

      <main
        ref={triggerRef}
        className="relative w-full"
        style={{
          height: webglSupported ? (isMobile ? '880vh' : '1100vh') : 'auto',
        }}
      >
        <div
          ref={pinRef}
          className={
            webglSupported ? 'relative h-screen w-full overflow-hidden' : 'relative w-full'
          }
        >
          <Taj3DStage
            scrollStateRef={scrollStateRef}
            webglSupported={webglSupported}
            onSceneReady={handleSceneReady}
            onOpenModal={setModalType}
            onOpenConcierge={openConcierge}
          />
        </div>
      </main>

      {webglSupported && (
        <>
          <TourChrome activeScene={activeScene} onOpenModal={setModalType} />
          <StoryOverlays progress={progress} onOpenModal={setModalType} />
        </>
      )}

      <Suspense fallback={null}>
        {modalType && (
          <HeritageModal
            modalType={modalType}
            onSwitchModal={setModalType}
            onClose={() => setModalType(null)}
          />
        )}
        {hasOpenedConcierge && (
          <ConciergeDrawer
            isOpen={conciergeOpen}
            onClose={() => setConciergeOpen(false)}
            onOpenModal={setModalType}
          />
        )}
      </Suspense>
    </div>
  );
}

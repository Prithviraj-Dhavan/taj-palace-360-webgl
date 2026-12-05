import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { TOUR_SCENES, scrollToProgress, type ModalType, type TourScene } from '../data/tourData';

interface TourChromeProps {
  activeScene: TourScene;
  onOpenModal: (type: ModalType) => void;
}

export function TourChrome({ activeScene, onOpenModal }: TourChromeProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isLightBackdrop = activeScene.id === 'exterior';

  const jumpTo = (anchor: number) => {
    setDrawerOpen(false);
    scrollToProgress(anchor);
  };

  return (
    <>
      {/* Transparent Floating Architectural Header */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-30">
        <div className="flex w-full items-center justify-between gap-6 px-6 py-5 md:px-10">
          <button
            type="button"
            onClick={() => jumpTo(0)}
            className="pointer-events-auto flex cursor-pointer flex-col text-left shrink-0"
          >
            <span
              className={`font-editorial text-2xl font-semibold tracking-[0.3em] transition-colors duration-300 md:text-4xl whitespace-nowrap ${
                isLightBackdrop
                  ? 'text-[#0B0A09] drop-shadow-[0_1px_10px_rgba(246,242,234,0.85)] hover:text-[#422C00]'
                  : 'text-shadow-cinematic text-[#F6F2EA] hover:text-[#C6A46C]'
              }`}
            >
              TAJ
            </span>
            <span
              className={`text-[11px] font-semibold tracking-[0.26em] uppercase transition-colors duration-300 md:text-xs whitespace-nowrap ${
                isLightBackdrop
                  ? 'text-[#281E12] drop-shadow-[0_1px_8px_rgba(246,242,234,0.85)]'
                  : 'text-shadow-cinematic text-[#DFC394]'
              }`}
            >
              Mahal Palace · Mumbai
            </span>
          </button>

          <div className="pointer-events-auto flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle tour menu"
              className="inline-flex cursor-pointer rounded-full border border-[#C6A46C]/80 bg-[#0B0A09]/90 p-2.5 text-[#F6F2EA] shadow-lg backdrop-blur-md lg:hidden"
            >
              {drawerOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Chapter Menu */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B0A09]/98 px-8 py-24 lg:hidden"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close tour menu"
              className="absolute top-5 right-6 cursor-pointer border border-[#C6A46C]/35 p-2 text-[#F6F2EA]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <nav className="flex flex-col gap-5" aria-label="Mobile chapters">
              {TOUR_SCENES.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => jumpTo(scene.anchor)}
                  className="font-editorial flex cursor-pointer items-center gap-3 text-left text-3xl font-light text-[#F6F2EA] hover:text-[#C6A46C]"
                >
                  <span>{scene.label}</span>
                  {scene.is360 && (
                    <span className="border border-[#C6A46C]/50 px-2 py-0.5 font-sans text-[9px] tracking-[0.2em] text-[#C6A46C] uppercase">
                      360°
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onOpenModal('booking');
              }}
              className="w-full cursor-pointer border border-[#C6A46C] bg-[#C6A46C] py-3.5 text-xs font-medium tracking-[0.24em] text-[#0B0A09] uppercase"
            >
              Check Availability
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

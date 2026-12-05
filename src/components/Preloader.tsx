import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface PreloaderProps {
  isReady: boolean;
}

export function Preloader({ isReady }: PreloaderProps) {
  const [percent, setPercent] = useState(14);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPercent((prev) => {
        if (isReady) return Math.min(100, prev + 18);
        return prev < 84 ? prev + 6 : prev;
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [isReady]);

  useEffect(() => {
    if (isReady && percent >= 100 && !dismissed) {
      const t = window.setTimeout(() => setDismissed(true), 220);
      return () => window.clearTimeout(t);
    }
  }, [isReady, percent, dismissed]);

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0A09]"
        >
          <span className="font-editorial text-3xl font-light tracking-[0.42em] text-[#F6F2EA] md:text-4xl">
            TAJ
          </span>
          <span className="mt-2 text-[10px] tracking-[0.34em] text-[#C6A46C]/85 uppercase">
            360° Heritage Experience · Mumbai
          </span>
          <div className="mt-7 h-px w-52 overflow-hidden bg-[#F6F2EA]/15">
            <div
              className="h-full bg-[#C6A46C] transition-[width] duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="mt-3 font-mono text-[10px] tracking-[0.3em] text-[#C6A46C]/80 tabular-nums">
            {percent}%
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

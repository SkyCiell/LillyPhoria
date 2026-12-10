import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Logo } from './Logo';

interface BookOpeningSplashProps {
  ready: boolean;
  onComplete: () => void;
}

const COVER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const PAGE_EASE: [number, number, number, number] = [0.26, 0.88, 0.32, 1];

export function BookOpeningSplash({
  ready,
  onComplete,
}: BookOpeningSplashProps) {
  const prefersReducedMotion = useReducedMotion();
  const [sequenceDone, setSequenceDone] = useState(false);
  const [slowNetwork, setSlowNetwork] = useState(false);
  const [exiting, setExiting] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Minimum time for the cover lift + page turns to play naturally
  useEffect(() => {
    const minDurationMs = prefersReducedMotion ? 220 : 1850;
    const seqTimer = window.setTimeout(() => {
      setSequenceDone(true);
    }, minDurationMs);

    const slowTimer = window.setTimeout(() => {
      setSlowNetwork(true);
    }, 2400);

    return () => {
      window.clearTimeout(seqTimer);
      window.clearTimeout(slowTimer);
    };
  }, [prefersReducedMotion]);

  // Begin smooth exit once both animation sequence and app readiness finish
  useEffect(() => {
    if (!sequenceDone || !ready) return;
    setExiting(true);
    const doneTimer = window.setTimeout(
      () => {
        onCompleteRef.current();
      },
      prefersReducedMotion ? 180 : 480
    );
    return () => window.clearTimeout(doneTimer);
  }, [sequenceDone, ready, prefersReducedMotion]);

  return (
    <AnimatePresence>
      <motion.div
        role="status"
        aria-live="polite"
        aria-label="Opening LillyPhoria library"
        initial={{ opacity: 1 }}
        animate={{ opacity: exiting ? 0 : 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.18 : 0.45,
          ease: COVER_EASE,
        }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#F7EAF7] px-6"
      >
        {/* Subtle LILLY ambient lavender glow behind the book */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(216, 175, 220, 0.38) 0%, rgba(183, 165, 211, 0.14) 42%, rgba(247, 234, 247, 0) 74%)',
          }}
        />

        {/* 3D Book Stage */}
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0.9 }
              : { opacity: 0, scale: 0.92, y: 14 }
          }
          animate={
            exiting
              ? prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.06, y: -6 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          transition={{ duration: 0.55, ease: COVER_EASE }}
          className="relative flex items-center justify-center"
          style={{ perspective: '1800px' }}
        >
          {/* Contact shadow beneath the book */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 h-7 w-[88%] rounded-full bg-[#282639]/25 blur-lg"
          />

          {/* Book Volume Container */}
          <div
            className="relative h-[300px] w-[216px] sm:h-[360px] sm:w-[260px]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Back Hardcover Board */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-r-md rounded-l-[3px] border border-[#9884B7]/45 bg-[#282639] shadow-[0_24px_48px_-16px_rgba(40,38,57,0.55)]"
              style={{ transform: 'translateZ(-6px)' }}
            />

            {/* Right-side compressed paper block & base inner page */}
            <div
              aria-hidden="true"
              className="absolute inset-y-[5px] left-[4px] right-[5px] overflow-hidden rounded-r-[4px] border border-[#C8BED0] shadow-inner"
              style={{
                background:
                  'linear-gradient(90deg, #EDE4DA 0%, #FAF6F0 14%, #FCF9F4 100%)',
                transform: 'translateZ(0px)',
              }}
            >
              {/* Inner spine shading */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#30243F]/22 via-[#595279]/8 to-transparent" />
              {/* Subtle ruled paper lines */}
              <div className="relative z-10 flex h-full flex-col justify-center px-6 py-8">
                <div className="space-y-3 opacity-45">
                  <div className="h-px w-4/5 bg-[#9884B7]" />
                  <div className="h-px w-full bg-[#B7A5D3]" />
                  <div className="h-px w-11/12 bg-[#B7A5D3]" />
                  <div className="h-px w-3/4 bg-[#B7A5D3]" />
                  <div className="h-px w-5/6 bg-[#B7A5D3]" />
                </div>
              </div>
              {/* Subtle right page edge thickness */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-[4px] bg-gradient-to-l from-[#D5C9DA] to-transparent" />
            </div>

            {/* Individual Turning Paper Pages */}
            {!prefersReducedMotion
              ? [0, 1, 2].map((pageIdx) => {
                  const delay = 0.65 + pageIdx * 0.24;
                  return (
                    <motion.div
                      key={pageIdx}
                      aria-hidden="true"
                      initial={{ rotateY: 0 }}
                      animate={{ rotateY: -162 + pageIdx * 4 }}
                      transition={{
                        delay,
                        duration: 0.72,
                        ease: PAGE_EASE,
                      }}
                      className="pointer-events-none absolute inset-y-[6px] left-[4px] right-[6px]"
                      style={{
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        zIndex: 10 + (3 - pageIdx),
                        willChange: 'transform',
                      }}
                    >
                      {/* Front face of turning sheet (warm paper tone) */}
                      <div
                        className="absolute inset-0 overflow-hidden rounded-r-[4px] border border-[#D4C8DA]/80 shadow-[-6px_2px_16px_-6px_rgba(40,38,57,0.25)]"
                        style={{
                          background:
                            'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 18%, #FDFBF7 100%)',
                          backfaceVisibility: 'hidden',
                        }}
                      >
                        <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-[#30243F]/18 to-transparent" />
                      </div>

                      {/* Back face of turning sheet */}
                      <div
                        className="absolute inset-0 overflow-hidden rounded-l-[4px] border border-[#D4C8DA]/80 shadow-[6px_2px_16px_-6px_rgba(40,38,57,0.2)]"
                        style={{
                          background:
                            'linear-gradient(270deg, #EAE0D5 0%, #F7F1E9 22%, #FBF8F3 100%)',
                          transform: 'rotateY(180deg)',
                          backfaceVisibility: 'hidden',
                        }}
                      />
                    </motion.div>
                  );
                })
              : null}

            {/* 3D Rotating Front Hardcover */}
            <motion.div
              aria-hidden="true"
              initial={{ rotateY: 0 }}
              animate={{
                rotateY: prefersReducedMotion ? -20 : -168,
              }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.22,
                duration: prefersReducedMotion ? 0.2 : 0.92,
                ease: COVER_EASE,
              }}
              className="pointer-events-none absolute inset-0"
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                zIndex: 25,
                willChange: 'transform',
              }}
            >
              {/* Outer Front Cover (LILLY Deep Violet Hardcover) */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-r-md rounded-l-[3px] border border-[#9884B7]/55 p-6 text-center shadow-[0_18px_38px_-14px_rgba(40,38,57,0.6)]"
                style={{
                  background:
                    'linear-gradient(145deg, #39324F 0%, #30243F 52%, #241C31 100%)',
                  backfaceVisibility: 'hidden',
                }}
              >
                {/* Book spine binding crease */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#181222]/75 via-[#9884B7]/20 to-transparent" />

                {/* Subtle inner frame */}
                <div className="flex h-full w-full flex-col items-center justify-center rounded-sm border border-[#D8AFDC]/30 px-4">
                  <Logo variant="icon" size="lg" alt="" />
                  <p className="mt-4 font-editorial text-3xl font-semibold tracking-wide text-[#FCF7FD]">
                    LillyPhoria
                  </p>
                </div>
              </div>

              {/* Inner Cover Lining (visible after cover rotates past 90deg) */}
              <div
                className="absolute inset-0 rounded-l-md rounded-r-[3px] border border-[#9884B7]/45"
                style={{
                  background:
                    'linear-gradient(270deg, #2B2438 0%, #39324F 100%)',
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              >
                <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-[#181222]/45 to-transparent" />
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Subtle slow-network message only if loading takes longer than expected */}
        {slowNetwork && !ready ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
            className="mt-8 text-xs font-medium text-[#595279]"
          >
            Preparing the reading room…
          </motion.p>
        ) : null}
      </motion.div>
    </AnimatePresence>
  );
}

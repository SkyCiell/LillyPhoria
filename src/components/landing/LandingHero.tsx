import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight, BookOpen, RefreshCw } from 'lucide-react';
import { getBookPassages } from '../../data/bookQuotations';
import type { Book, Profile } from '../../types/database';
import { BookCover } from '../ui/BookCover';
import { Logo } from '../ui/Logo';

interface LandingHeroProps {
  books: Book[];
  profile: Profile | null;
  getBookHref: (bookId: number) => string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LandingHero({
  books,
  profile,
  getBookHref,
}: LandingHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const [stackHovered, setStackHovered] = useState(false);
  const [activeBookIndex, setActiveBookIndex] = useState(0);
  const [passageIndex, setPassageIndex] = useState(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 110, damping: 22 });
  const springY = useSpring(mouseY, { stiffness: 110, damping: 22 });

  const bookTiltY = useTransform(springX, [-1, 1], [-10, 10]);
  const bookTiltX = useTransform(springY, [-1, 1], [7, -7]);
  const stackShiftX = useTransform(springX, [-1, 1], [-12, 12]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const scrollDepthMain = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const scrollDepthStack = useTransform(scrollYProgress, [0, 1], [0, -24]);

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const heroPool = useMemo(() => books.slice(0, 4), [books]);
  const centerBook = heroPool[activeBookIndex] ?? books[0];
  const stackBooks = useMemo(
    () => heroPool.filter((b) => b.id !== centerBook?.id).slice(0, 3),
    [heroPool, centerBook]
  );
  const passages = useMemo(
    () => (centerBook ? getBookPassages(centerBook) : []),
    [centerBook]
  );
  const currentPassage =
    passages.length > 0 ? passages[passageIndex % passages.length] : null;
  const workspacePath = profile?.role === 'admin' ? '/admin' : '/student';

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden border-b border-[#9884B7]/30 bg-[#F7EAF7]"
    >
      {/* Subtle LILLY lavender ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 70% 48%, rgba(216, 175, 220, 0.42) 0%, rgba(183, 165, 211, 0.16) 42%, rgba(247, 234, 247, 0) 76%)',
        }}
      />

      {/* Minimal Header Navigation */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center">
          <Logo variant="primary" size="md" />
        </Link>

        <nav
          aria-label="Landing navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[#4A4566] md:flex"
        >
          <a href="#showcase" className="transition-colors hover:text-[#303242]">
            Showcase
          </a>
          <a href="#shelves" className="transition-colors hover:text-[#303242]">
            Shelves
          </a>
          <a href="#genres" className="transition-colors hover:text-[#303242]">
            Genres
          </a>
          <a href="#about" className="transition-colors hover:text-[#303242]">
            About
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          {profile ? (
            <Link
              to={workspacePath}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#69699A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#595279]"
            >
              <span>
                {profile.role === 'admin' ? 'Admin Desk' : 'Reading Room'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-10 items-center rounded-lg px-3.5 py-2 text-sm font-medium text-[#303242] transition-colors hover:bg-[#E6C5E6]/60"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-10 items-center rounded-lg bg-[#69699A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#595279]"
              >
                Join Library
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Main Hero Grid */}
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-[0.95fr_1.25fr] lg:px-8 lg:pt-10 lg:pb-24">
        <div>
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE_OUT }}
            className="font-editorial text-5xl font-semibold leading-[1.02] text-[#303242] sm:text-6xl lg:text-[4.35rem]"
          >
            Every Book Holds a Different World.
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: EASE_OUT }}
            className="mt-5 max-w-lg text-base leading-relaxed text-[#4A4566] sm:text-lg"
          >
            Find your next story, explore new perspectives, and discover
            something worth reading.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <a
              href="#showcase"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#69699A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#595279]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Explore Collection</span>
            </a>
            <a
              href="#reading-experience"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#9884B7]/60 bg-[#FCF7FD] px-5 py-3 text-sm font-semibold text-[#303242] transition-colors hover:bg-[#E6C5E6]/50"
            >
              <span>Discover LILLY</span>
              <ArrowDown className="h-4 w-4 text-[#595279]" aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        {/* Prominent 3D Open Book + Rearranging Physical Stack */}
        <div
          className="relative mx-auto flex w-full max-w-[640px] flex-col items-center justify-center gap-6 lg:items-end"
          style={{ perspective: '1800px' }}
        >
          {/* Large Centerpiece Open 3D Book */}
          {centerBook ? (
            <motion.div
              style={{
                y: prefersReducedMotion ? 0 : scrollDepthMain,
                rotateY: prefersReducedMotion ? 0 : bookTiltY,
                rotateX: prefersReducedMotion ? 0 : bookTiltX,
                transformStyle: 'preserve-3d',
              }}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, scale: 0.92, y: 20 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.14, ease: EASE_OUT }}
              className="relative z-20 w-full max-w-[340px] sm:max-w-[470px] lg:max-w-[520px]"
            >
              <div
                className="relative h-[300px] w-full sm:h-[360px]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Thick Hardcover Binding & Multi-Layer Page Edges */}
                <div className="absolute inset-0 rounded-md border border-[#9884B7]/60 bg-[#282639] p-2 shadow-[0_34px_64px_-18px_rgba(40,38,57,0.62)]">
                  <div className="grid h-full w-full grid-cols-2 overflow-hidden rounded-sm border-x-[4px] border-[#E7DAEC]">
                    {/* Left Spread: Printed Front Cover */}
                    <div className="relative flex items-center justify-center border-r border-[#9884B7]/40 bg-[#30243F] p-5 sm:p-7">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={`hero-cover-${centerBook.id}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.96 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.96 }
                          }
                          transition={{ duration: 0.35, ease: EASE_OUT }}
                          className="w-32 overflow-hidden rounded-r-xs rounded-l-[2px] border border-[#D8AFDC]/40 shadow-[0_18px_32px_-12px_rgba(16,12,24,0.85)] sm:w-44"
                        >
                          <Link
                            to={getBookHref(centerBook.id)}
                            aria-label={`Open ${centerBook.title}`}
                            className="block"
                          >
                            <BookCover
                              coverUrl={centerBook.cover_url}
                              title={centerBook.title}
                              category={centerBook.type_name}
                              className="aspect-[2/3] w-full"
                            />
                          </Link>
                        </motion.div>
                      </AnimatePresence>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-[#181222]/35 to-transparent"
                      />
                    </div>

                    {/* Right Spread: Warm Printed Book Page */}
                    <div
                      className="relative flex flex-col justify-between p-5 text-[#303242] sm:p-7"
                      style={{
                        background:
                          'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#282639]/20 to-transparent" />
                      <div className="relative z-10 flex-1 overflow-hidden pr-1">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`hero-page-${centerBook.id}-${passageIndex}`}
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: 6 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -6 }
                            }
                            transition={{ duration: 0.32, ease: EASE_OUT }}
                          >
                            <p className="text-[11px] font-medium text-[#595279]">
                              {currentPassage?.noteKind ??
                                'Original Editorial Note'}
                            </p>
                            <blockquote className="mt-2.5 line-clamp-5 font-editorial text-sm italic leading-relaxed text-[#303242] sm:line-clamp-6 sm:text-[17px] sm:leading-7">
                              {currentPassage?.text || centerBook.synopsis}
                            </blockquote>
                            <p className="mt-3 truncate text-xs font-semibold text-[#595279]">
                              {centerBook.title}
                            </p>
                            <p className="truncate text-[11px] text-[#69699A]">
                              by {centerBook.author}
                            </p>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      <div className="relative z-20 mt-3 flex items-center justify-between gap-2 border-t border-[#9884B7]/25 pt-3">
                        {passages.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPassageIndex((prev) => (prev + 1) % passages.length)
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#595279] underline decoration-[#9884B7]/70 underline-offset-4 transition-colors hover:text-[#303242]"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Turn page</span>
                          </button>
                        ) : (
                          <span />
                        )}
                        <Link
                          to={getBookHref(centerBook.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#595279] hover:text-[#303242]"
                        >
                          <span>Open Volume</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Page-Turn Sweep on Volume or Passage Change */}
                {!prefersReducedMotion ? (
                  <motion.div
                    key={`hero-turn-${centerBook.id}-${passageIndex}`}
                    aria-hidden="true"
                    initial={{ rotateY: 0, opacity: 0.95 }}
                    animate={{ rotateY: -166, opacity: 0 }}
                    transition={{ duration: 0.65, ease: EASE_OUT }}
                    className="pointer-events-none absolute inset-y-2.5 right-2.5 w-[calc(50%-10px)] rounded-r-sm border border-[#D4C8DA]"
                    style={{
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      background:
                        'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 22%, #FDFBF7 100%)',
                    }}
                  />
                ) : null}

                {/* Subtle Animated Breathing Paper Leaves */}
                {!prefersReducedMotion ? (
                  <>
                    <motion.div
                      aria-hidden="true"
                      animate={{ rotateY: [-4, -18, -4] }}
                      transition={{
                        duration: 5.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="pointer-events-none absolute inset-y-2.5 right-2.5 w-[calc(50%-10px)] rounded-r-sm border border-[#D4C8DA]/80 shadow-[-8px_2px_18px_-8px_rgba(40,38,57,0.25)]"
                      style={{
                        transformOrigin: 'left center',
                        background:
                          'linear-gradient(90deg, rgba(234,224,213,0.75) 0%, rgba(252,249,244,0.65) 24%, rgba(255,255,255,0.4) 100%)',
                      }}
                    />
                  </>
                ) : null}
              </div>
            </motion.div>
          ) : null}

          {/* Rearranging Stack of Physical Books Beneath */}
          {stackBooks.length > 0 ? (
            <motion.div
              style={{
                x: prefersReducedMotion ? 0 : stackShiftX,
                y: prefersReducedMotion ? 0 : scrollDepthStack,
              }}
              onPointerEnter={() => setStackHovered(true)}
              onPointerLeave={() => setStackHovered(false)}
              className="relative z-10 flex w-full max-w-[520px] items-end justify-center gap-3 px-2 pt-2 sm:justify-end"
            >
              {stackBooks.map((book, idx) => {
                const restRotate = (idx - 1) * 3;
                const fanRotate = (idx - 1) * 10;
                const fanShiftX = (idx - 1) * 12;
                return (
                  <motion.div
                    key={book.id}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 20 }
                    }
                    animate={{
                      opacity: 1,
                      y: stackHovered && !prefersReducedMotion ? -8 : 0,
                      rotateZ: prefersReducedMotion
                        ? 0
                        : stackHovered
                          ? fanRotate
                          : restRotate,
                      x: prefersReducedMotion
                        ? 0
                        : stackHovered
                          ? fanShiftX
                          : 0,
                    }}
                    transition={{
                      duration: 0.45,
                      delay: stackHovered ? idx * 0.03 : 0.25 + idx * 0.06,
                      ease: EASE_OUT,
                    }}
                    className="w-24 shrink-0 sm:w-28"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = heroPool.findIndex(
                          (b) => b.id === book.id
                        );
                        if (nextIdx >= 0) {
                          setActiveBookIndex(nextIdx);
                          setPassageIndex(0);
                        }
                      }}
                      aria-label={`Select ${book.title} for open book`}
                      className="relative block w-full rounded-r-sm rounded-l-[2px] border border-[#9884B7]/55 text-left shadow-[0_16px_28px_-12px_rgba(40,38,57,0.48)]"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-[3px] -right-[3px] w-[3px] rounded-r-[1px] border-y border-r border-[#C9B7D9] bg-[#F7EAF7]"
                      />
                      <div className="relative overflow-hidden rounded-r-sm rounded-l-[2px]">
                        <BookCover
                          coverUrl={book.cover_url}
                          title={book.title}
                          category={book.type_name}
                          className="aspect-[2/3] w-full"
                        />
                        <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3" />
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

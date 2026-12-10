import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { Book } from '../../types/database';
import { BookCover } from '../ui/BookCover';

interface ScrollOpenBookSectionProps {
  book?: Book;
  getBookHref: (bookId: number) => string;
}

export function ScrollOpenBookSection({
  book,
  getBookHref,
}: ScrollOpenBookSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const coverRotateY = useTransform(
    scrollYProgress,
    [0.14, 0.45],
    prefersReducedMotion ? [-164, -164] : [0, -166]
  );
  const pageOneRotateY = useTransform(
    scrollYProgress,
    [0.34, 0.62],
    prefersReducedMotion ? [-158, -158] : [0, -160]
  );
  const pageTwoRotateY = useTransform(
    scrollYProgress,
    [0.44, 0.68],
    prefersReducedMotion ? [-154, -154] : [0, -156]
  );
  const pageThreeRotateY = useTransform(
    scrollYProgress,
    [0.54, 0.78],
    prefersReducedMotion ? [-146, -146] : [0, -148]
  );
  const bookLiftY = useTransform(scrollYProgress, [0.1, 0.5, 0.9], [24, 0, -18]);

  return (
    <section
      id="reading-experience"
      ref={sectionRef}
      className="relative overflow-hidden border-y border-[#9884B7]/25 bg-[#FCF7FD] py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        {/* Scroll-Driven 3D Open Book */}
        <motion.div
          style={{
            y: prefersReducedMotion ? 0 : bookLiftY,
            perspective: '1800px',
          }}
          className="relative mx-auto flex items-center justify-center"
        >
          <div
            className="relative h-[340px] w-[246px] sm:h-[430px] sm:w-[310px]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Back Hardcover */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-r-md rounded-l-[3px] border border-[#9884B7]/45 bg-[#282639] shadow-[0_28px_52px_-16px_rgba(40,38,57,0.5)]"
              style={{ transform: 'translateZ(-6px)' }}
            />

            {/* Revealed Right Reading Page */}
            <div
              className="absolute inset-y-[5px] left-[4px] right-[5px] flex flex-col justify-between overflow-hidden rounded-r-sm border border-[#D4C8DA] p-5 text-[#303242] sm:p-6"
              style={{
                background:
                  'linear-gradient(90deg, #EAE0D5 0%, #FAF6F0 14%, #FCF9F4 100%)',
                transform: 'translateZ(0px)',
              }}
            >
              <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#30243F]/18 to-transparent" />
              <div className="relative z-10">
                <p className="text-xs font-medium text-[#595279]">
                  {book?.type_name ?? 'Featured Volume'}
                </p>
                <h3 className="mt-1 font-editorial text-xl font-semibold leading-snug text-[#303242] sm:text-2xl">
                  {book?.title ?? 'Inside the Reading Room'}
                </h3>
                <p className="mt-3 line-clamp-6 text-xs leading-6 text-[#4A4566] sm:text-sm">
                  {book?.synopsis ||
                    'Turn through curated volumes with comfortable serif typography, adjustable spacing, and distraction-free preview chapters.'}
                </p>
              </div>
              {book ? (
                <Link
                  to={`/books/${book.id}/preview`}
                  className="relative z-10 inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Preview Reader</span>
                </Link>
              ) : null}
            </div>

            {/* Scroll-Turning Paper Leaf 3 */}
            <motion.div
              aria-hidden="true"
              style={{
                rotateY: pageThreeRotateY,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                zIndex: 10,
              }}
              className="pointer-events-none absolute inset-y-[6px] left-[4px] right-[6px]"
            >
              <div
                className="absolute inset-0 rounded-r-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 18%, #FDFBF7 100%)',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute inset-0 rounded-l-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(270deg, #EAE0D5 0%, #F7F1E9 22%, #FBF8F3 100%)',
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              />
            </motion.div>

            {/* Scroll-Turning Paper Leaf 2 */}
            <motion.div
              aria-hidden="true"
              style={{
                rotateY: pageTwoRotateY,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                zIndex: 12,
              }}
              className="pointer-events-none absolute inset-y-[6px] left-[4px] right-[6px]"
            >
              <div
                className="absolute inset-0 rounded-r-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 18%, #FDFBF7 100%)',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute inset-0 rounded-l-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(270deg, #EAE0D5 0%, #F7F1E9 22%, #FBF8F3 100%)',
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              />
            </motion.div>

            {/* Scroll-Turning Paper Leaf 1 */}
            <motion.div
              aria-hidden="true"
              style={{
                rotateY: pageOneRotateY,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                zIndex: 16,
              }}
              className="pointer-events-none absolute inset-y-[6px] left-[4px] right-[6px]"
            >
              <div
                className="absolute inset-0 rounded-r-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 18%, #FDFBF7 100%)',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute inset-0 rounded-l-sm border border-[#D4C8DA]/85"
                style={{
                  background:
                    'linear-gradient(270deg, #EAE0D5 0%, #F7F1E9 22%, #FBF8F3 100%)',
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              />
            </motion.div>

            {/* Scroll-Driven Front Hardcover */}
            <motion.div
              aria-hidden="true"
              style={{
                rotateY: coverRotateY,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                zIndex: 25,
              }}
              className="pointer-events-none absolute inset-0"
            >
              <div
                className="absolute inset-0 overflow-hidden rounded-r-md rounded-l-[3px] border border-[#9884B7]/60 bg-[#30243F] shadow-[0_20px_40px_-14px_rgba(40,38,57,0.55)]"
                style={{ backfaceVisibility: 'hidden' }}
              >
                {book ? (
                  <BookCover
                    coverUrl={book.cover_url}
                    title={book.title}
                    category={book.type_name}
                    className="h-full w-full"
                  />
                ) : null}
                <div className="book-spine-crease absolute inset-y-0 left-0 w-4" />
              </div>
              <div
                className="absolute inset-0 rounded-l-md rounded-r-[3px] border border-[#9884B7]/45 bg-[#2B2438]"
                style={{
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              />
            </motion.div>
          </div>
        </motion.div>

        {/* Editorial Narrative */}
        <div>
          <h2 className="font-editorial text-4xl font-semibold leading-tight text-[#303242] sm:text-5xl">
            Designed Around the Quiet Rhythm of Turning a Page.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4A4566]">
            Before borrowing a single copy, step inside a distraction-free
            preview edition. Adjust typography, switch between warm lavender
            paper and evening ink themes, and borrow directly when a story
            captures you.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {book ? (
              <Link
                to={getBookHref(book.id)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#69699A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#595279]"
              >
                <span>Inspect Featured Volume</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] px-5 py-2.5 text-sm font-semibold text-[#303242] transition-colors hover:bg-[#E6C5E6]/60"
            >
              Sign In to Borrow
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

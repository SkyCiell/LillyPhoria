import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, RefreshCw } from 'lucide-react';
import { getBookPassages } from '../../data/bookQuotations';
import type { Book } from '../../types/database';
import { BookCover } from '../ui/BookCover';

interface HorizontalBookshelfProps {
  books: Book[];
  getBookHref: (bookId: number) => string;
}

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HEIGHT_VARIATIONS = [
  'h-[176px] sm:h-[208px]',
  'h-[192px] sm:h-[224px]',
  'h-[168px] sm:h-[198px]',
  'h-[184px] sm:h-[216px]',
];

interface ShelfBookItemProps {
  book: Book;
  index: number;
  isSelected: boolean;
  shiftDirection: -1 | 0 | 1;
  heightClass: string;
  onSelect: () => void;
}

function ShelfBookItem({
  book,
  index,
  isSelected,
  shiftDirection,
  heightClass,
  onSelect,
}: ShelfBookItemProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const isPeeking = hovered && !isSelected;

  return (
    <motion.button
      type="button"
      aria-pressed={isSelected}
      aria-label={book.title}
      onClick={onSelect}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') setHovered(false);
      }}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      animate={{
        x: prefersReducedMotion ? 0 : shiftDirection * 6,
        y: isSelected ? -16 : isPeeking && !prefersReducedMotion ? -8 : 0,
        scale: isSelected ? 0.94 : 1,
        opacity: isSelected ? 0.38 : 1,
      }}
      transition={{
        duration: 0.38,
        delay: hovered ? 0 : Math.min(index * 0.04, 0.2),
        ease: BOOK_EASE,
      }}
      style={{ perspective: '1100px' }}
      className="group relative shrink-0 text-left focus:outline-none"
    >
      <div
        className={`relative aspect-[2/3] w-auto ${heightClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back Hardcover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-r-sm rounded-l-[2px] border border-[#9884B7]/50 bg-[#282639] shadow-[0_14px_24px_-12px_rgba(40,38,57,0.5)]"
        />

        {/* Layered Warm-Paper Page Block */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[3px] left-1 right-[-3px] rounded-r-[2px] border-r border-[#D4C8DA] bg-[#EFE6DC]"
          style={{ transform: 'translateZ(0.5px)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[2px] left-0.5 right-[-1px] rounded-r-[2px] border-r border-[#D4C8DA] bg-[#FAF5EE]"
          style={{ transform: 'translateZ(1px)' }}
        />

        {/* Revealed Inner Reading Page on Hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 overflow-hidden rounded-r-[2px] border border-[#D4C8DA] p-2.5 text-[#303242]"
          style={{
            background:
              'linear-gradient(90deg, #EAE0D5 0%, #FAF6F0 18%, #FCF9F4 100%)',
            transform: 'translateZ(1.5px)',
          }}
        >
          <p className="line-clamp-2 font-editorial text-xs font-semibold leading-snug text-[#303242]">
            {book.title}
          </p>
          <div className="mt-2 space-y-1 opacity-45">
            <div className="h-px w-full bg-[#9884B7]" />
            <div className="h-px w-4/5 bg-[#9884B7]" />
            <div className="h-px w-3/5 bg-[#9884B7]" />
          </div>
        </div>

        {/* Subtle Inner Turning Leaf on Hover */}
        <motion.div
          aria-hidden="true"
          animate={{
            rotateY: isPeeking && !prefersReducedMotion ? -18 : 0,
          }}
          transition={{ duration: 0.42, delay: 0.04, ease: BOOK_EASE }}
          className="pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 rounded-r-[2px] border border-[#D4C8DA]/80 bg-[#FAF6F0]"
          style={{
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            zIndex: 6,
          }}
        />

        {/* Front Cover Rotating Open Around Spine */}
        <motion.div
          aria-hidden="true"
          animate={{
            rotateY: isPeeking && !prefersReducedMotion ? -46 : 0,
          }}
          transition={{ duration: 0.42, ease: BOOK_EASE }}
          className="pointer-events-none absolute inset-0"
          style={{
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            zIndex: 12,
          }}
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-r-sm rounded-l-[2px] border border-[#9884B7]/55 bg-[#282639] shadow-[0_10px_20px_-10px_rgba(40,38,57,0.48)]"
            style={{
              transform: 'translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <BookCover
              coverUrl={book.cover_url}
              title={book.title}
              category={book.type_name}
              className="h-full w-full pointer-events-none select-none"
            />
            <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3" />
          </div>
          <div
            className="absolute inset-0 rounded-l-sm rounded-r-[2px] border border-[#9884B7]/45 bg-[#30243F]"
            style={{
              transform: 'rotateY(180deg) translateZ(1px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          />
        </motion.div>
      </div>
    </motion.button>
  );
}

export function HorizontalBookshelf({
  books,
  getBookHref,
}: HorizontalBookshelfProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<number>(books[0]?.id ?? 0);
  const [passageIndex, setPassageIndex] = useState(0);

  const shelfBooks = useMemo(() => books.slice(0, 8), [books]);
  const shelfRows = useMemo(() => {
    const rows: Book[][] = [];
    for (let i = 0; i < shelfBooks.length; i += 4) {
      rows.push(shelfBooks.slice(i, i + 4));
    }
    return rows;
  }, [shelfBooks]);

  const activeBook =
    shelfBooks.find((b) => b.id === selectedId) ?? shelfBooks[0] ?? null;

  const activePassages = useMemo(
    () => (activeBook ? getBookPassages(activeBook) : []),
    [activeBook]
  );
  const currentPassage =
    activePassages.length > 0
      ? activePassages[passageIndex % activePassages.length]
      : null;

  if (books.length === 0) return null;

  return (
    <section id="shelves" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#9884B7]/30 pb-6">
          <h2 className="font-editorial text-4xl font-semibold text-[#303242] sm:text-5xl">
            Across the Reading Shelves
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#4A4566]">
            Select any volume from the shelves to open its pages on the reading
            desk.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-12 lg:grid-cols-12">
          {/* Left: Structured Multi-Tier Physical Bookshelf */}
          <div className="space-y-10 lg:col-span-7">
            {shelfRows.map((row, rowIdx) => {
              const selectedIdxInRow = row.findIndex(
                (b) => b.id === activeBook?.id
              );

              return (
                <div
                  key={rowIdx}
                  className="rounded-lg border border-[#9884B7]/25 bg-[#FCF7FD]/55 px-4 pt-6 pb-2 sm:px-7"
                >
                  <div className="flex flex-wrap items-end justify-center gap-5 sm:flex-nowrap sm:justify-between sm:gap-6">
                    {row.map((book, colIdx) => {
                      const globalIdx = rowIdx * 4 + colIdx;
                      const isSelected = activeBook?.id === book.id;
                      const shiftDirection: -1 | 0 | 1 =
                        selectedIdxInRow === -1 || isSelected
                          ? 0
                          : colIdx < selectedIdxInRow
                            ? -1
                            : 1;

                      return (
                        <ShelfBookItem
                          key={book.id}
                          book={book}
                          index={globalIdx}
                          isSelected={isSelected}
                          shiftDirection={shiftDirection}
                          heightClass={
                            HEIGHT_VARIATIONS[
                              globalIdx % HEIGHT_VARIATIONS.length
                            ]!
                          }
                          onSelect={() => {
                            setSelectedId(book.id);
                            setPassageIndex(0);
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Subtle Realistic Architectural Shelf Ledge */}
                  <div
                    aria-hidden="true"
                    className="mt-3 h-[6px] rounded-xs border-t border-[#FCF7FD]/70 bg-[#595279]/85 shadow-[0_10px_18px_-6px_rgba(40,38,57,0.45)]"
                  />
                </div>
              );
            })}
          </div>

          {/* Right: Focused Open-Book Presentation */}
          <div className="lg:sticky lg:top-8 lg:col-span-5">
            {activeBook ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBook.id}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 18, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -10, scale: 0.97 }
                  }
                  transition={{ duration: 0.42, ease: BOOK_EASE }}
                  style={{ perspective: '1600px' }}
                >
                  {/* Open Book Spread */}
                  <div
                    className="relative overflow-hidden rounded-md border border-[#9884B7]/55 bg-[#282639] p-2 shadow-[0_28px_52px_-18px_rgba(40,38,57,0.58)]"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div className="grid min-h-[340px] grid-cols-1 overflow-hidden rounded-sm border-x-[3px] border-[#E8DCEC] sm:grid-cols-2">
                      {/* Left Page: Cover & Edition */}
                      <div className="relative flex flex-col justify-between border-b border-[#9884B7]/35 bg-[#30243F] p-5 text-[#FCF7FD] sm:border-r sm:border-b-0">
                        <div className="mx-auto w-28 overflow-hidden rounded-xs border border-[#D8AFDC]/35 shadow-lg sm:w-32">
                          <BookCover
                            coverUrl={activeBook.cover_url}
                            title={activeBook.title}
                            category={activeBook.type_name}
                            className="aspect-[2/3] w-full"
                          />
                        </div>
                        <div className="mt-4">
                          <p className="text-xs text-[#D8AFDC]">
                            {activeBook.type_name}
                            {activeBook.release_year
                              ? ` · ${activeBook.release_year}`
                              : ''}
                          </p>
                          <p className="mt-1 font-editorial text-lg font-semibold leading-snug text-[#FCF7FD]">
                            {activeBook.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#E6C5E6]">
                            by {activeBook.author}
                          </p>
                          <p className="mt-2 text-xs text-[#B7A5D3]">
                            {activeBook.available_stock} of {activeBook.stock}{' '}
                            copies available
                          </p>
                        </div>
                      </div>

                      {/* Right Page: Warm Paper Literary Quotation & Actions */}
                      <div
                        className="relative flex flex-col justify-between p-5 text-[#303242]"
                        style={{
                          background:
                            'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                        }}
                      >
                        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#282639]/18 to-transparent" />
                        <div className="relative z-10">
                          {currentPassage ? (
                            <AnimatePresence mode="wait">
                              <motion.div
                                key={`${activeBook.id}-${passageIndex}`}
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
                                transition={{ duration: 0.32, ease: BOOK_EASE }}
                              >
                                <p className="text-[11px] font-medium text-[#595279]">
                                  {currentPassage.noteKind}
                                </p>
                                <blockquote className="mt-2 font-editorial text-lg italic leading-relaxed text-[#303242] sm:text-[1.2rem]">
                                  {currentPassage.text}
                                </blockquote>
                                <p className="mt-3 text-xs font-medium text-[#595279]">
                                  — {activeBook.title}, {activeBook.author}
                                </p>
                              </motion.div>
                            </AnimatePresence>
                          ) : null}

                          {activePassages.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPassageIndex(
                                  (prev) => (prev + 1) % activePassages.length
                                )
                              }
                              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7]/70 underline-offset-4 transition-colors hover:text-[#303242]"
                            >
                              <RefreshCw
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Another note</span>
                            </button>
                          ) : null}
                        </div>

                        <div className="relative z-10 mt-5 flex flex-wrap gap-2.5 border-t border-[#9884B7]/25 pt-4">
                          <Link
                            to={`/books/${activeBook.id}/preview`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] px-3 py-1.5 text-xs font-semibold text-[#303242] transition-colors hover:bg-[#E6C5E6]/70"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-[#595279]" aria-hidden="true" />
                            <span>Read Preview</span>
                          </Link>
                          <Link
                            to={getBookHref(activeBook.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#69699A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#595279]"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Realistic Page-Turn Sweep on Book or Passage Switch */}
                    {!prefersReducedMotion ? (
                      <motion.div
                        key={`turn-${activeBook.id}-${passageIndex}`}
                        aria-hidden="true"
                        initial={{ rotateY: 0, opacity: 0.95 }}
                        animate={{ rotateY: -165, opacity: 0 }}
                        transition={{ duration: 0.68, ease: BOOK_EASE }}
                        className="pointer-events-none absolute inset-y-2 right-2 hidden w-[calc(50%-8px)] rounded-r-sm border border-[#D4C8DA] sm:block"
                        style={{
                          transformOrigin: 'left center',
                          transformStyle: 'preserve-3d',
                          background:
                            'linear-gradient(90deg, #EAE0D5 0%, #FAF5EE 22%, #FDFBF7 100%)',
                        }}
                      />
                    ) : null}
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

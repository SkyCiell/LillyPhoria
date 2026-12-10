import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { Book } from '../../types/database';
import { BookCover } from '../ui/BookCover';

interface ExploreGenresSectionProps {
  books: Book[];
  getBookHref: (bookId: number) => string;
}

interface GenreEntry {
  name: string;
  featuredBook: Book;
  books: Book[];
}

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface GenreRowBookProps {
  book: Book;
  isActive: boolean;
}

function GenreRowBook({ book, isActive }: GenreRowBookProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const open = (hovered || isActive) && !prefersReducedMotion;

  return (
    <div
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') setHovered(false);
      }}
      style={{ perspective: '900px' }}
      className="relative w-14 shrink-0 sm:w-16"
    >
      <motion.div
        animate={{
          x: open ? 6 : 0,
          y: open ? -4 : 0,
          rotateY: open ? -10 : 0,
        }}
        transition={{ duration: 0.36, ease: BOOK_EASE }}
        className="relative aspect-[2/3] w-full"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back Hardcover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-r-xs rounded-l-[2px] border border-[#9884B7]/50 bg-[#282639] shadow-[0_10px_18px_-10px_rgba(40,38,57,0.5)]"
        />

        {/* Layered Page Edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[2px] left-1 right-[-2px] rounded-r-[1px] border-r border-[#D4C8DA] bg-[#EFE6DC]"
          style={{ transform: 'translateZ(0.5px)' }}
        />

        {/* Inner Warm Paper Page */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 rounded-r-[1px] border border-[#D4C8DA] bg-[#FAF6F0]"
          style={{ transform: 'translateZ(1px)' }}
        />

        {/* Rotating Front Cover */}
        <motion.div
          aria-hidden="true"
          animate={{ rotateY: open ? -44 : 0 }}
          transition={{ duration: 0.4, ease: BOOK_EASE }}
          className="pointer-events-none absolute inset-0"
          style={{
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            zIndex: 10,
          }}
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-r-xs rounded-l-[2px] border border-[#9884B7]/50 bg-[#282639]"
            style={{
              transform: 'translateZ(1.5px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <BookCover
              coverUrl={book.cover_url}
              title={book.title}
              category={book.type_name}
              className="h-full w-full"
            />
            <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-2" />
          </div>
          <div
            className="absolute inset-0 rounded-l-xs rounded-r-[2px] border border-[#9884B7]/40 bg-[#30243F]"
            style={{
              transform: 'rotateY(180deg) translateZ(1px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}

export function ExploreGenresSection({
  books,
  getBookHref,
}: ExploreGenresSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const genreEntries = useMemo<GenreEntry[]>(() => {
    const map = new Map<string, Book[]>();
    for (const book of books) {
      for (const genre of book.genres) {
        const list = map.get(genre) ?? [];
        list.push(book);
        map.set(genre, list);
      }
    }

    const usedFeaturedIds = new Set<number>();
    const entries: GenreEntry[] = [];

    for (const [name, list] of map.entries()) {
      if (entries.length >= 6) break;
      const distinctBook =
        list.find((b) => !usedFeaturedIds.has(b.id)) ?? list[0];
      if (!distinctBook) continue;
      usedFeaturedIds.add(distinctBook.id);
      entries.push({
        name,
        featuredBook: distinctBook,
        books: list,
      });
    }

    return entries;
  }, [books]);

  const [selectedGenre, setSelectedGenre] = useState<string>(
    genreEntries[0]?.name ?? ''
  );

  const activeEntry =
    genreEntries.find((g) => g.name === selectedGenre) ??
    genreEntries[0] ??
    null;

  if (genreEntries.length === 0) return null;

  return (
    <div id="genres" className="border-t border-[#9884B7]/30 pt-16">
      <div>
        <h2 className="font-editorial text-4xl font-semibold text-[#303242] sm:text-5xl">
          Explore Genres
        </h2>
        <p className="mt-2 max-w-xl text-sm text-[#4A4566]">
          Select a genre to lift its volume and turn through matching titles.
        </p>
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-12">
        {/* Left: Editorial Genre Rows with Interactive Physical Books */}
        <div className="divide-y divide-[#9884B7]/30 border-y border-[#9884B7]/30 lg:col-span-6">
          {genreEntries.map((entry) => {
            const isActive = activeEntry?.name === entry.name;
            return (
              <button
                key={entry.name}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedGenre(entry.name)}
                className={`group flex w-full items-center justify-between gap-5 px-3 py-4 text-left transition-colors ${
                  isActive ? 'bg-[#FCF7FD]' : 'hover:bg-[#FCF7FD]/75'
                }`}
              >
                <div className="flex min-w-0 items-center gap-5">
                  <GenreRowBook book={entry.featuredBook} isActive={isActive} />
                  <div className="min-w-0">
                    <p className="font-editorial text-2xl font-semibold text-[#303242] sm:text-3xl">
                      {entry.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#595279]">
                      {entry.books.length}{' '}
                      {entry.books.length === 1 ? 'volume' : 'volumes'} ·{' '}
                      {entry.featuredBook.title}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    isActive
                      ? 'translate-x-1 text-[#303242]'
                      : 'text-[#595279] group-hover:translate-x-1'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Right: Open Genre Volume with Page-Turn Reveal */}
        <div className="lg:sticky lg:top-8 lg:col-span-6">
          {activeEntry ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeEntry.name}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotateY: 10, scale: 0.97 }
                }
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotateY: -10, scale: 0.97 }
                }
                transition={{ duration: 0.42, ease: BOOK_EASE }}
                style={{ perspective: '1600px' }}
              >
                <div
                  className="relative overflow-hidden rounded-md border border-[#9884B7]/55 bg-[#282639] p-2 shadow-[0_28px_52px_-18px_rgba(40,38,57,0.55)]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div className="grid min-h-[340px] grid-cols-1 overflow-hidden rounded-sm border-x-[3px] border-[#E8DCEC] sm:grid-cols-2">
                    {/* Left Page: Featured Genre Cover */}
                    <div className="relative flex flex-col justify-between border-b border-[#9884B7]/35 bg-[#30243F] p-5 text-[#FCF7FD] sm:border-r sm:border-b-0">
                      <Link
                        to={getBookHref(activeEntry.featuredBook.id)}
                        className="mx-auto block w-28 overflow-hidden rounded-xs border border-[#D8AFDC]/40 shadow-lg transition-transform duration-300 hover:-translate-y-1 sm:w-32"
                      >
                        <BookCover
                          coverUrl={activeEntry.featuredBook.cover_url}
                          title={activeEntry.featuredBook.title}
                          category={activeEntry.featuredBook.type_name}
                          className="aspect-[2/3] w-full"
                        />
                      </Link>
                      <div className="mt-4">
                        <h3 className="font-editorial text-3xl font-semibold text-[#FCF7FD]">
                          {activeEntry.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#D8AFDC]">
                          {activeEntry.books.length}{' '}
                          {activeEntry.books.length === 1
                            ? 'volume'
                            : 'volumes'}{' '}
                          in this genre
                        </p>
                      </div>
                    </div>

                    {/* Right Page: Warm Paper List of Genre Books */}
                    <div
                      className="relative flex flex-col justify-between p-5 text-[#303242]"
                      style={{
                        background:
                          'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#282639]/18 to-transparent" />
                      <div className="relative z-10">
                        <p className="text-xs font-medium text-[#595279]">
                          Titles in {activeEntry.name}
                        </p>
                        <ul className="mt-3 divide-y divide-[#9884B7]/25 border-y border-[#9884B7]/25">
                          {activeEntry.books.slice(0, 4).map((book, idx) => (
                            <motion.li
                              key={book.id}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, x: 8 }
                              }
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                duration: 0.3,
                                delay: 0.12 + idx * 0.05,
                                ease: BOOK_EASE,
                              }}
                            >
                              <Link
                                to={getBookHref(book.id)}
                                className="group flex items-center justify-between gap-3 py-2.5 transition-colors hover:text-[#595279]"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-editorial text-lg font-semibold leading-snug text-[#303242] group-hover:text-[#595279]">
                                    {book.title}
                                  </p>
                                  <p className="truncate text-[11px] text-[#595279]">
                                    {book.author} · {book.type_name}
                                  </p>
                                </div>
                                <ArrowRight
                                  className="h-3.5 w-3.5 shrink-0 text-[#595279] transition-transform duration-200 group-hover:translate-x-1"
                                  aria-hidden="true"
                                />
                              </Link>
                            </motion.li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        to={getBookHref(activeEntry.featuredBook.id)}
                        className="relative z-10 mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                      >
                        <span>Open {activeEntry.featuredBook.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {/* Page-Turn Sweep on Genre Switch */}
                  {!prefersReducedMotion ? (
                    <motion.div
                      key={`genre-turn-${activeEntry.name}`}
                      aria-hidden="true"
                      initial={{ rotateY: 0, opacity: 0.95 }}
                      animate={{ rotateY: -164, opacity: 0 }}
                      transition={{ duration: 0.65, ease: BOOK_EASE }}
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
  );
}

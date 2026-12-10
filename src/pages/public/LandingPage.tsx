import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getPublicCatalog } from '../../services/bookService';
import type { Book } from '../../types/database';
import { PhysicalBookVolume } from '../../components/books/PhysicalBookVolume';
import { ExploreGenresSection } from '../../components/landing/ExploreGenresSection';
import { HorizontalBookshelf } from '../../components/landing/HorizontalBookshelf';
import { LandingHero } from '../../components/landing/LandingHero';
import { ScrollOpenBookSection } from '../../components/landing/ScrollOpenBookSection';
import { Logo } from '../../components/ui/Logo';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LandingPage() {
  const { profile } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePopularIdx, setActivePopularIdx] = useState(0);

  useEffect(() => {
    let active = true;
    getPublicCatalog()
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch(() => {
        if (active) setBooks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getBookHref = (bookId: number) => {
    if (profile?.role === 'student') return `/student/books/${bookId}`;
    if (profile?.role === 'admin') return `/admin/books/${bookId}/edit`;
    return `/books/${bookId}/preview`;
  };

  const leadShowcaseBook = books[0] ?? null;
  const shelfShowcaseBooks = useMemo(() => books.slice(1, 7), [books]);

  const popularBooks = useMemo(
    () =>
      [...books]
        .sort(
          (a, b) =>
            b.stock - b.available_stock - (a.stock - a.available_stock)
        )
        .slice(0, 4),
    [books]
  );

  const collectionsByFormat = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of books) {
      const list = map.get(book.type_name) ?? [];
      list.push(book);
      map.set(book.type_name, list);
    }
    return Array.from(map.entries()).slice(0, 3);
  }, [books]);

  const scrollFeaturedBook = books[1] ?? books[0];

  return (
    <div className="min-h-dvh bg-[#F7EAF7] text-[#303242]">
      {/* 1. Hero Section — A World Made of Books */}
      <LandingHero books={books} profile={profile} getBookHref={getBookHref} />

      {/* 2. Curated Volumes — Asymmetrical Lead Volume + Tiered Library Shelf */}
      <section
        id="showcase"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#9884B7]/30 pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-editorial text-4xl font-semibold text-[#303242] sm:text-5xl">
              Curated Volumes
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#4A4566]">
              Hover any volume to lift it from the shelf and open its cover.
            </p>
          </div>
          <Link
            to={
              profile
                ? profile.role === 'admin'
                  ? '/admin/books'
                  : '/student/catalog'
                : '/login'
            }
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
          >
            <span>Browse full catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <div className="aspect-[2/3] max-w-[260px] animate-pulse rounded-sm bg-[#E6C5E6]/60 lg:col-span-5" />
            <div className="grid grid-cols-3 gap-6 lg:col-span-7">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[2/3] animate-pulse rounded-sm bg-[#E6C5E6]/60"
                />
              ))}
            </div>
          </div>
        ) : leadShowcaseBook ? (
          <div className="mt-12 grid items-start gap-12 lg:grid-cols-12">
            {/* Left: Large Featured Physical Book */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="lg:col-span-5"
            >
              <div className="rounded-xl border border-[#9884B7]/35 bg-[#FCF7FD] p-6 sm:p-8">
                <Link
                  to={getBookHref(leadShowcaseBook.id)}
                  aria-label={leadShowcaseBook.title}
                  className="mx-auto block max-w-[240px]"
                >
                  <PhysicalBookVolume
                    coverUrl={leadShowcaseBook.cover_url}
                    title={leadShowcaseBook.title}
                    category={leadShowcaseBook.type_name}
                  />
                </Link>
                <div
                  aria-hidden="true"
                  className="mx-auto mt-3 h-2.5 w-4/5 rounded-sm border-t border-[#FCF7FD]/80 bg-gradient-to-b from-[#D8AFDC]/75 to-[#B7A5D3]/55 shadow-[0_10px_18px_-8px_rgba(40,38,57,0.35)]"
                />

                <div className="mt-6">
                  <p className="text-xs font-medium text-[#595279]">
                    {leadShowcaseBook.type_name}
                    {leadShowcaseBook.release_year
                      ? ` · ${leadShowcaseBook.release_year}`
                      : ''}
                  </p>
                  <h3 className="mt-1 font-editorial text-3xl font-semibold text-[#303242]">
                    <Link
                      to={getBookHref(leadShowcaseBook.id)}
                      className="hover:text-[#595279]"
                    >
                      {leadShowcaseBook.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-[#4A4566]">
                    by {leadShowcaseBook.author}
                  </p>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#4A4566]">
                    {leadShowcaseBook.synopsis}
                  </p>
                  <Link
                    to={getBookHref(leadShowcaseBook.id)}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                  >
                    <span>Inspect &amp; Read Preview</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.div>

            {/* Right: Two-Row Library Shelf */}
            <div className="space-y-10 lg:col-span-7">
              {[0, 3].map((startIdx) => {
                const rowBooks = shelfShowcaseBooks.slice(
                  startIdx,
                  startIdx + 3
                );
                if (rowBooks.length === 0) return null;
                return (
                  <div key={startIdx}>
                    <div className="grid grid-cols-2 gap-6 px-2 sm:grid-cols-3">
                      {rowBooks.map((book, idx) => (
                        <motion.article
                          key={book.id}
                          initial={
                            prefersReducedMotion ? false : { opacity: 0, y: 18 }
                          }
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{
                            duration: 0.45,
                            delay: idx * 0.06,
                            ease: EASE_OUT,
                          }}
                          className="flex flex-col"
                        >
                          <Link
                            to={getBookHref(book.id)}
                            aria-label={book.title}
                            className="block"
                          >
                            <PhysicalBookVolume
                              coverUrl={book.cover_url}
                              title={book.title}
                              category={book.type_name}
                            />
                          </Link>
                          <h3 className="mt-4 line-clamp-1 font-editorial text-lg font-semibold text-[#303242]">
                            <Link
                              to={getBookHref(book.id)}
                              className="hover:text-[#595279]"
                            >
                              {book.title}
                            </Link>
                          </h3>
                          <p className="truncate text-xs text-[#595279]">
                            {book.author}
                          </p>
                        </motion.article>
                      ))}
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-4 h-2.5 rounded-sm border-t border-[#FCF7FD]/80 bg-gradient-to-b from-[#D8AFDC]/70 to-[#B7A5D3]/50 shadow-[0_12px_20px_-10px_rgba(40,38,57,0.34)]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. Featured Collections — Alternating Editorial Shelf Bands */}
      {collectionsByFormat.length > 0 ? (
        <section className="border-y border-[#9884B7]/25 bg-[#FCF7FD] py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-editorial text-4xl font-semibold text-[#303242] sm:text-5xl">
              Featured Collections
            </h2>

            <div className="mt-10 divide-y divide-[#9884B7]/25 border-y border-[#9884B7]/25">
              {collectionsByFormat.map(([formatName, items], idx) => {
                const shelfPair = items.slice(0, 3);
                const leadBook = items[0];
                if (!leadBook) return null;
                const reverseOrder = idx % 2 === 1;

                return (
                  <motion.div
                    key={formatName}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 18 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, ease: EASE_OUT }}
                    className="grid items-center gap-8 py-10 lg:grid-cols-12"
                  >
                    <div
                      className={`lg:col-span-7 ${
                        reverseOrder ? 'lg:order-2' : ''
                      }`}
                    >
                      <div className="flex items-end gap-4 px-2 pb-3 sm:gap-6">
                        {shelfPair.map((book, bIdx) => (
                          <Link
                            key={book.id}
                            to={getBookHref(book.id)}
                            aria-label={book.title}
                            className={`shrink-0 ${
                              bIdx === 0
                                ? 'w-28 sm:w-36'
                                : bIdx === 1
                                  ? 'w-24 sm:w-32'
                                  : 'hidden w-24 sm:block sm:w-28'
                            }`}
                          >
                            <PhysicalBookVolume
                              coverUrl={book.cover_url}
                              title={book.title}
                              category={book.type_name}
                            />
                          </Link>
                        ))}
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-2.5 rounded-sm border-t border-[#FCF7FD]/80 bg-gradient-to-b from-[#D8AFDC]/75 to-[#B7A5D3]/55 shadow-[0_12px_20px_-10px_rgba(40,38,57,0.34)]"
                      />
                    </div>

                    <div
                      className={`lg:col-span-5 ${
                        reverseOrder ? 'lg:order-1' : ''
                      }`}
                    >
                      <h3 className="font-editorial text-3xl font-semibold text-[#303242] sm:text-4xl">
                        {formatName}
                      </h3>
                      <p className="mt-2 text-sm text-[#4A4566]">
                        {items.length}{' '}
                        {items.length === 1 ? 'volume' : 'volumes'} cataloged,
                        including {leadBook.title}.
                      </p>
                      <Link
                        to={getBookHref(leadBook.id)}
                        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                      >
                        <span>Open {leadBook.title}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. Horizontal Book Shelf Section */}
      <HorizontalBookshelf books={books} getBookHref={getBookHref} />

      {/* 5. Scroll-Driven Book Opening & Reading Experience */}
      <ScrollOpenBookSection
        book={scrollFeaturedBook}
        getBookHref={getBookHref}
      />

      {/* 6. Popular on the Shelves — Interactive Rearranging 3D Book Stack */}
      <section className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {popularBooks.length > 0 ? (
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left: Interactive 3D Fanning Book Stack */}
            <div
              className="relative flex min-h-[340px] items-center justify-center lg:col-span-6"
              style={{ perspective: '1400px' }}
            >
              {popularBooks.map((book, idx) => {
                const offset = idx - activePopularIdx;
                const isFront = idx === activePopularIdx;
                return (
                  <motion.div
                    key={book.id}
                    animate={
                      prefersReducedMotion
                        ? { opacity: isFront ? 1 : 0.35 }
                        : {
                            x: offset * 44,
                            y: Math.abs(offset) * 10 - (isFront ? 10 : 0),
                            rotateZ: offset * 5,
                            rotateY: isFront ? -12 : offset * 4,
                            scale: isFront ? 1.04 : 0.92,
                            opacity: Math.abs(offset) > 2 ? 0.55 : 1,
                          }
                    }
                    transition={{ duration: 0.48, ease: EASE_OUT }}
                    style={{
                      zIndex: 20 - Math.abs(offset),
                      transformStyle: 'preserve-3d',
                    }}
                    className="absolute w-48 sm:w-56"
                  >
                    <Link
                      to={getBookHref(book.id)}
                      aria-label={book.title}
                      onClick={(e) => {
                        if (!isFront) {
                          e.preventDefault();
                          setActivePopularIdx(idx);
                        }
                      }}
                      className="block"
                    >
                      <PhysicalBookVolume
                        coverUrl={book.cover_url}
                        title={book.title}
                        category={book.type_name}
                      />
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Right: Editorial Title Selector */}
            <div className="lg:col-span-6">
              <h2 className="font-editorial text-4xl font-semibold text-[#303242] sm:text-5xl">
                Popular on the Shelves
              </h2>
              <div className="mt-6 divide-y divide-[#9884B7]/30 border-y border-[#9884B7]/30">
                {popularBooks.map((book, idx) => {
                  const isActive = idx === activePopularIdx;
                  return (
                    <div
                      key={book.id}
                      onMouseEnter={() => setActivePopularIdx(idx)}
                      className={`flex items-center justify-between gap-4 py-4 px-2 transition-colors ${
                        isActive ? 'bg-[#FCF7FD]' : 'hover:bg-[#FCF7FD]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePopularIdx(idx)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-editorial text-2xl font-semibold text-[#303242]">
                          {book.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#595279]">
                          by {book.author} · {book.type_name}
                        </p>
                      </button>
                      <Link
                        to={getBookHref(book.id)}
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#595279] hover:text-[#303242]"
                      >
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Explore Genres — Interactive Physical Book Selection */}
        <ExploreGenresSection books={books} getBookHref={getBookHref} />
      </section>

      {/* 7. About LILLY */}
      <section
        id="about"
        className="dark-panel border-t border-[#9884B7]/35 bg-[#282639] py-16 text-[#FCF7FD] sm:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
          <div>
            <h2 className="font-editorial text-4xl font-semibold leading-tight text-[#FCF7FD] sm:text-5xl">
              A Digital School Library Built for Careful Reading.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#E6C5E6]/90">
              LillyPhoria connects students and librarians with verified shelf
              holdings, atomic borrowing and return tracking, and
              distraction-free preview editions—all backed by a live relational
              catalog.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to={
                  profile
                    ? profile.role === 'admin'
                      ? '/admin'
                      : '/student'
                    : '/register'
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9884B7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B7A5D3] hover:text-[#282639]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {profile ? 'Enter Reading Room' : 'Create Student Account'}
                </span>
              </Link>
              {!profile ? (
                <Link
                  to="/login"
                  className="inline-flex min-h-11 items-center rounded-lg border border-[#9884B7]/55 px-5 py-2.5 text-sm font-semibold text-[#FCF7FD] transition-colors hover:bg-[#393650]"
                >
                  Sign In
                </Link>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 border-t border-[#9884B7]/30 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <div>
              <p className="font-editorial text-4xl font-semibold text-[#D8AFDC] tabular-nums">
                {books.length}
              </p>
              <p className="mt-1 text-xs text-[#E6C5E6]">Cataloged Editions</p>
            </div>
            <div>
              <p className="font-editorial text-4xl font-semibold text-[#FCF7FD] tabular-nums">
                {collectionsByFormat.length || 6}
              </p>
              <p className="mt-1 text-xs text-[#E6C5E6]">Literary Formats</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Minimal LILLY Footer */}
      <footer className="border-t border-[#9884B7]/25 bg-[#F7EAF7] py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Logo variant="primary" size="md" />
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#4A4566]"
          >
            <a href="#showcase" className="hover:text-[#303242]">
              Showcase
            </a>
            <a href="#shelves" className="hover:text-[#303242]">
              Shelves
            </a>
            <a href="#genres" className="hover:text-[#303242]">
              Genres
            </a>
            <Link to="/login" className="hover:text-[#303242]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#303242]">
              Register
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

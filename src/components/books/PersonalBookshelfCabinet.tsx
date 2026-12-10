import { useMemo, useState, type MutableRefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Library } from 'lucide-react';
import type { Book, Genre, TransactionWithRelations } from '../../types/database';
import { BookCover } from '../ui/BookCover';

export type ShelfCollectionKey =
  | 'all'
  | 'my_loans'
  | 'recent'
  | 'recommended';

interface PersonalBookshelfCabinetProps {
  books: Book[];
  activeLoans: TransactionWithRelations[];
  genres: Genre[];
  hiddenCoverBookId: number | null;
  coverRefs: MutableRefObject<Map<number, HTMLDivElement | null>>;
  onOpenBook: (book: Book, triggerEl: HTMLButtonElement | null) => void;
}

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const BOOK_HEIGHTS = [
  'h-[188px] sm:h-[224px]',
  'h-[204px] sm:h-[242px]',
  'h-[180px] sm:h-[214px]',
  'h-[196px] sm:h-[234px]',
];

interface CabinetBookProps {
  book: Book;
  index: number;
  isHidden: boolean;
  isHovered: boolean;
  shiftDir: -1 | 0 | 1;
  heightClass: string;
  loanStatus?: string;
  coverRefCallback: (el: HTMLDivElement | null) => void;
  onHoverChange: (hovered: boolean) => void;
  onSelect: (triggerEl: HTMLButtonElement) => void;
}

function CabinetBook({
  book,
  index,
  isHidden,
  isHovered,
  shiftDir,
  heightClass,
  loanStatus,
  coverRefCallback,
  onHoverChange,
  onSelect,
}: CabinetBookProps) {
  const prefersReducedMotion = useReducedMotion();
  const open = isHovered && !isHidden && !prefersReducedMotion;

  return (
    <motion.button
      type="button"
      aria-label={`${book.title} by ${book.author}`}
      onClick={(e) => onSelect(e.currentTarget)}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') onHoverChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') onHoverChange(false);
      }}
      onFocus={() => onHoverChange(true)}
      onBlur={() => onHoverChange(false)}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{
        opacity: isHidden ? 0 : 1,
        x: prefersReducedMotion ? 0 : shiftDir * 7,
        y: open ? -12 : 0,
      }}
      transition={{
        duration: 0.38,
        delay: isHovered ? 0 : Math.min(index * 0.04, 0.24),
        ease: BOOK_EASE,
      }}
      style={{ perspective: '1100px' }}
      className="group relative shrink-0 text-left focus:outline-none"
    >
      <div
        ref={coverRefCallback}
        className={`relative aspect-[2/3] w-auto ${heightClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back Hardcover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-r-sm rounded-l-[2px] border border-[#9884B7]/55 bg-[#282639] shadow-[0_16px_28px_-12px_rgba(18,14,28,0.75)]"
        />

        {/* Layered Page-Edge Thickness */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[3px] left-1 right-[-3px] rounded-r-[2px] border-r border-[#D8AFDC]/70 bg-[#EAE0D5]"
          style={{ transform: 'translateZ(0.5px)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[2px] left-0.5 right-[-1px] rounded-r-[2px] border-r border-[#D8AFDC]/80 bg-[#FAF6F0]"
          style={{ transform: 'translateZ(1px)' }}
        />

        {/* Inner Warm Paper Page Glimpse */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 overflow-hidden rounded-r-[2px] border border-[#D4C8DA] p-3 text-[#303242]"
          style={{
            background:
              'linear-gradient(90deg, #EAE0D5 0%, #FAF6F0 16%, #FCF9F4 100%)',
            transform: 'translateZ(1.5px)',
          }}
        >
          <p className="line-clamp-2 font-editorial text-xs font-semibold leading-snug text-[#303242]">
            {book.title}
          </p>
          <p className="mt-1 truncate text-[10px] text-[#595279]">
            {book.author}
          </p>
          <div className="mt-2.5 space-y-1 opacity-45">
            <div className="h-px w-full bg-[#9884B7]" />
            <div className="h-px w-4/5 bg-[#9884B7]" />
            <div className="h-px w-3/5 bg-[#9884B7]" />
          </div>
        </div>

        {/* Front Cover Leaf Opening Around Spine */}
        <motion.div
          aria-hidden="true"
          animate={{
            rotateY: open ? -44 : 0,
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
            className="absolute inset-0 overflow-hidden rounded-r-sm rounded-l-[2px] border border-[#9884B7]/60 bg-[#282639] shadow-[0_12px_22px_-10px_rgba(18,14,28,0.65)]"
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
            <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3.5" />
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

      {/* Contact Shadow on Shelf */}
      <div
        aria-hidden="true"
        className="mx-auto mt-1 h-1.5 w-11/12 rounded-full bg-[#181424]/55 blur-[3px]"
      />

      {/* Title & Status Below Spine */}
      <div className="mt-2 w-28 sm:w-32">
        <p className="truncate font-editorial text-sm font-semibold text-[#FCF7FD]">
          {book.title}
        </p>
        <p className="truncate text-[11px] text-[#D8AFDC]">
          {loanStatus ? loanStatus : book.author}
        </p>
      </div>
    </motion.button>
  );
}

export function PersonalBookshelfCabinet({
  books,
  activeLoans,
  genres,
  hiddenCoverBookId,
  coverRefs,
  onOpenBook,
}: PersonalBookshelfCabinetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeCollection, setActiveCollection] =
    useState<ShelfCollectionKey>('all');
  const [selectedGenreId, setSelectedGenreId] = useState<number | 'all'>('all');
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const loanByBookId = useMemo(() => {
    const map = new Map<number, TransactionWithRelations>();
    for (const tx of activeLoans) {
      if (tx.book?.id) {
        map.set(tx.book.id, tx);
      }
    }
    return map;
  }, [activeLoans]);

  const myLoanBooks = useMemo(() => {
    const result: Book[] = [];
    for (const tx of activeLoans) {
      const fromCatalog = books.find((b) => b.id === tx.book_id);
      if (fromCatalog) {
        result.push(fromCatalog);
      } else if (tx.book) {
        result.push({
          id: tx.book.id,
          series_id: null,
          series_title: null,
          type_id: 1,
          type_name: tx.book.type_name,
          volume_number: 1,
          title: tx.book.title,
          author: tx.book.author,
          illustrator: null,
          publisher: null,
          release_year: null,
          synopsis: '',
          cover_url: tx.book.cover_url,
          isbn: tx.book.isbn,
          age_rating: null,
          stock: tx.book.stock,
          available_stock: tx.book.available_stock,
          genres: [],
          genre_ids: [],
          created_at: tx.created_at,
          updated_at: tx.created_at,
        });
      }
    }
    return result;
  }, [activeLoans, books]);

  const recommendedBooks = useMemo(
    () => books.filter((b) => !loanByBookId.has(b.id) && b.available_stock > 0),
    [books, loanByBookId]
  );

  const displayedBooks = useMemo(() => {
    let base: Book[];
    if (activeCollection === 'my_loans') {
      base = myLoanBooks;
    } else if (activeCollection === 'recommended') {
      base = recommendedBooks;
    } else if (activeCollection === 'recent') {
      base = [...books].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      );
    } else {
      base = books;
    }

    if (selectedGenreId !== 'all') {
      base = base.filter((b) => b.genre_ids.includes(selectedGenreId));
    }
    return base.slice(0, 8);
  }, [
    activeCollection,
    books,
    myLoanBooks,
    recommendedBooks,
    selectedGenreId,
  ]);

  // Split into 2 compartments of up to 4 books each
  const shelfRows = useMemo(() => {
    const rows: Book[][] = [];
    for (let i = 0; i < displayedBooks.length; i += 4) {
      rows.push(displayedBooks.slice(i, i + 4));
    }
    return rows;
  }, [displayedBooks]);

  const collections: Array<{ key: ShelfCollectionKey; label: string }> = [
    { key: 'all', label: 'All Holdings' },
    { key: 'my_loans', label: `My Shelf (${myLoanBooks.length})` },
    { key: 'recent', label: 'Recently Added' },
    { key: 'recommended', label: 'Available to Borrow' },
  ];

  return (
    <section
      aria-label="Personal 3D Bookshelf"
      className="dark-panel rounded-xl border border-[#9884B7]/40 bg-[#303242] p-5 text-[#FCF7FD] shadow-[0_28px_56px_-20px_rgba(40,38,57,0.58)] sm:p-8"
    >
      {/* Cabinet Header & Collection Tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#9884B7]/25 pb-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-[#D8AFDC]">
            <Library className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-editorial text-3xl font-semibold text-[#FCF7FD] sm:text-4xl">
              Your Library Shelves
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#D8AFDC]/90">
            Hover to peek inside a cover, or select any volume to pull it from
            the shelf and read.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Bookshelf collections"
          className="flex flex-wrap gap-2"
        >
          {collections.map((col) => {
            const active = activeCollection === col.key;
            return (
              <button
                key={col.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCollection(col.key)}
                className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#D8AFDC] text-[#303242]'
                    : 'border border-[#9884B7]/40 bg-[#4A4566]/70 text-[#FCF7FD] hover:bg-[#595279]'
                }`}
              >
                {col.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Genre Shelf Filter */}
      {genres.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGenreId('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedGenreId === 'all'
                ? 'bg-[#69699A] text-[#FCF7FD]'
                : 'text-[#D8AFDC] hover:bg-[#4A4566]/60'
            }`}
          >
            All Genres
          </button>
          {genres.slice(0, 7).map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => setSelectedGenreId(genre.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedGenreId === genre.id
                  ? 'bg-[#69699A] text-[#FCF7FD]'
                  : 'text-[#D8AFDC] hover:bg-[#4A4566]/60'
              }`}
            >
              {genre.name}
            </button>
          ))}
        </div>
      ) : null}

      {/* Multi-Compartment Bookshelf Cabinet */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeCollection}-${selectedGenreId}`}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: BOOK_EASE }}
          className="mt-6 space-y-6"
        >
          {shelfRows.length === 0 ? (
            <div className="rounded-lg border border-[#9884B7]/30 bg-[#4A4566]/35 px-6 py-12 text-center">
              <BookOpen
                className="mx-auto h-7 w-7 text-[#D8AFDC]"
                aria-hidden="true"
              />
              <p className="mt-3 font-editorial text-2xl font-semibold text-[#FCF7FD]">
                No volumes on this shelf yet
              </p>
              <p className="mt-1 text-xs text-[#D8AFDC]">
                {activeCollection === 'my_loans'
                  ? 'Borrow a volume from All Holdings to place it on your personal shelf.'
                  : 'Try selecting All Genres to view every available edition.'}
              </p>
            </div>
          ) : (
            shelfRows.map((row, rowIdx) => {
              const hoveredIdx = row.findIndex((b) => b.id === hoveredId);
              return (
                <div
                  key={rowIdx}
                  className="relative rounded-lg border border-[#595279] bg-[#282639]/80 px-4 pt-6 pb-3 shadow-[inset_0_12px_28px_rgba(16,12,24,0.65)] sm:px-7"
                >
                  {/* Vertical Cabinet Dividers */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-2 left-1/2 hidden w-px bg-[#595279]/45 lg:block"
                  />

                  <div className="flex flex-wrap items-end justify-center gap-6 sm:justify-around sm:gap-8">
                    {row.map((book, colIdx) => {
                      const globalIdx = rowIdx * 4 + colIdx;
                      const isHovered = hoveredId === book.id;
                      const shiftDir: -1 | 0 | 1 =
                        hoveredIdx === -1 || isHovered
                          ? 0
                          : colIdx < hoveredIdx
                            ? -1
                            : 1;
                      const tx = loanByBookId.get(book.id);

                      return (
                        <CabinetBook
                          key={book.id}
                          book={book}
                          index={globalIdx}
                          isHidden={hiddenCoverBookId === book.id}
                          isHovered={isHovered}
                          shiftDir={shiftDir}
                          heightClass={
                            BOOK_HEIGHTS[globalIdx % BOOK_HEIGHTS.length]!
                          }
                          loanStatus={
                            tx
                              ? tx.status === 'pending'
                                ? 'Pending approval'
                                : 'Currently borrowed'
                              : undefined
                          }
                          coverRefCallback={(el) => {
                            coverRefs.current.set(book.id, el);
                          }}
                          onHoverChange={(h) =>
                            setHoveredId(h ? book.id : null)
                          }
                          onSelect={(triggerEl) => onOpenBook(book, triggerEl)}
                        />
                      );
                    })}
                  </div>

                  {/* Physical Shelf Plank */}
                  <div
                    aria-hidden="true"
                    className="mt-3 h-2.5 rounded-xs border-t border-[#9884B7]/45 bg-[#595279] shadow-[0_10px_20px_-6px_rgba(10,8,16,0.85)]"
                  />
                </div>
              );
            })
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

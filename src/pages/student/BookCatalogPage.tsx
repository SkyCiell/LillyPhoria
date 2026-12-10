import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Filter, Library, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { getCatalogMetadata, listBooks } from '../../services/bookService';
import { getErrorMessage } from '../../lib/api';
import type { Book, BookFilters, BookType, Genre } from '../../types/database';
import {
  InteractiveBookModal,
  type SelectedBookPayload,
} from '../../components/books/InteractiveBookModal';
import { PhysicalBookVolume } from '../../components/books/PhysicalBookVolume';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StockStatusChip } from '../../components/ui/StatusBadge';

export function BookCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';
  const initialGenreRaw = searchParams.get('genreId');
  const initialGenre =
    initialGenreRaw && Number.isInteger(Number(initialGenreRaw))
      ? Number(initialGenreRaw)
      : 'all';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [typeId, setTypeId] = useState<number | 'all'>('all');
  const [genreId, setGenreId] = useState<number | 'all'>(initialGenre);
  const [availability, setAvailability] =
    useState<NonNullable<BookFilters['availability']>>('all');
  const [sortBy, setSortBy] =
    useState<NonNullable<BookFilters['sortBy']>>('title_asc');
  const [page, setPage] = useState(1);

  const [bookTypes, setBookTypes] = useState<BookType[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBook, setSelectedBook] = useState<SelectedBookPayload | null>(
    null
  );
  const [hiddenCoverBookId, setHiddenCoverBookId] = useState<number | null>(
    null
  );
  const coverRefs = useRef(new Map<number, HTMLDivElement | null>());
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const pageSize = 12;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
      if (searchTerm.trim()) {
        setSearchParams({ search: searchTerm.trim() }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchTerm, setSearchParams]);

  useEffect(() => {
    getCatalogMetadata()
      .then((meta) => {
        setBookTypes(meta.types);
        setGenres(meta.genres);
      })
      .catch(() => {
        // Non-fatal: filters remain usable with All options
      });
  }, []);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listBooks({
        search: debouncedSearch,
        typeId,
        genreId,
        availability,
        sortBy,
        page,
        pageSize,
      });
      setBooks(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load book catalog.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeId, genreId, availability, sortBy, page]);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const handleOpenBook = (
    book: Book,
    triggerEl: HTMLButtonElement | null = null
  ) => {
    const coverEl = coverRefs.current.get(book.id);
    if (!coverEl) return;
    const rect = coverEl.getBoundingClientRect();
    lastTriggerRef.current = triggerEl;
    setHiddenCoverBookId(book.id);
    setSelectedBook({
      book,
      originRect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
      getSourceElement: () => coverRefs.current.get(book.id) ?? null,
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setTypeId('all');
    setGenreId('all');
    setAvailability('all');
    setSortBy('title_asc');
    setPage(1);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 border-b border-[#9884B7]/30 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-editorial text-3xl font-semibold text-[#303242] sm:text-4xl">
          Book Catalog
        </h1>
        <p className="font-mono text-xs font-semibold text-[#4A4566] tabular-nums">
          {total} {total === 1 ? 'volume' : 'volumes'}
        </p>
      </header>

      {/* Format Shelf Tabs */}
      {bookTypes.length > 0 ? (
        <div
          role="tablist"
          aria-label="Filter by book format"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={typeId === 'all'}
            onClick={() => {
              setTypeId('all');
              setPage(1);
            }}
            className={`rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors ${
              typeId === 'all'
                ? 'border-[#303242] bg-[#303242] text-[#FCF7FD]'
                : 'border-[#9884B7]/35 bg-[#FCF7FD] text-[#303242] hover:bg-[#EFE1F4]'
            }`}
          >
            All Formats
          </button>
          {bookTypes.map((bt) => (
            <button
              key={bt.id}
              type="button"
              role="tab"
              aria-selected={typeId === bt.id}
              onClick={() => {
                setTypeId(bt.id);
                setPage(1);
              }}
              className={`rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeId === bt.id
                  ? 'border-[#303242] bg-[#303242] text-[#FCF7FD]'
                  : 'border-[#9884B7]/35 bg-[#FCF7FD] text-[#303242] hover:bg-[#EFE1F4]'
              }`}
            >
              {bt.name}
            </button>
          ))}
        </div>
      ) : null}

      <section
        aria-label="Catalog filters"
        className="paper-folio grid gap-3 rounded-sm border border-[#9884B7]/30 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="catalog-search"
            className="block text-xs font-semibold text-[#303242]"
          >
            Search Title, Series, or ISBN
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#595279]"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Title, author, ISBN..."
              className="min-h-11 w-full rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] py-2 pr-3 pl-9 text-sm text-[#303242] placeholder:text-[#595279]/70 focus:border-[#595279]"
            />
          </div>
        </div>

        <SelectDropdown
          id="catalog-type"
          label="Book Format"
          value={String(typeId)}
          options={[
            { value: 'all', label: 'All Formats' },
            ...bookTypes.map((bt) => ({
              value: String(bt.id),
              label: bt.name,
            })),
          ]}
          onChange={(val) => {
            setTypeId(val === 'all' ? 'all' : Number(val));
            setPage(1);
          }}
        />

        <SelectDropdown
          id="catalog-genre"
          label="Genre"
          value={String(genreId)}
          options={[
            { value: 'all', label: 'All Genres' },
            ...genres.map((g) => ({
              value: String(g.id),
              label: g.name,
            })),
          ]}
          onChange={(val) => {
            setGenreId(val === 'all' ? 'all' : Number(val));
            setPage(1);
          }}
        />

        <SelectDropdown
          id="catalog-availability"
          label="Availability"
          value={availability}
          options={[
            { value: 'all', label: 'All Holdings' },
            { value: 'available', label: 'Available Only' },
            { value: 'out_of_stock', label: 'Out of Stock' },
          ]}
          onChange={(val) => {
            setAvailability(val as NonNullable<BookFilters['availability']>);
            setPage(1);
          }}
        />

        <SelectDropdown
          id="catalog-sort"
          label="Sort Order"
          value={sortBy}
          options={[
            { value: 'title_asc', label: 'Title (A to Z)' },
            { value: 'title_desc', label: 'Title (Z to A)' },
            { value: 'newest', label: 'Recently Added' },
            { value: 'year_desc', label: 'Release Year (Newest)' },
            { value: 'available_desc', label: 'Highest Availability' },
          ]}
          onChange={(val) => {
            setSortBy(val as NonNullable<BookFilters['sortBy']>);
            setPage(1);
          }}
        />
      </section>

      {loading ? (
        <LoadingState label="Searching library catalog..." />
      ) : error ? (
        <ErrorState
          title="Catalog query failed"
          message={error}
          onRetry={() => {
            void fetchCatalog();
          }}
        />
      ) : books.length === 0 ? (
        <EmptyState
          icon={<Library className="h-5 w-5" />}
          title="No books match your filters"
          description="Try broadening your search keywords or resetting the format, genre, and availability filters."
          action={
            <Button
              variant="outline"
              icon={<Filter className="h-3.5 w-3.5" />}
              onClick={resetFilters}
            >
              Reset Catalog Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book, idx) => {
              const isCoverHidden = hiddenCoverBookId === book.id;

              return (
                <motion.article
                  key={book.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(idx * 0.04, 0.3),
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group flex flex-col justify-between"
                >
                  <div>
                    <button
                      type="button"
                      onClick={(e) => handleOpenBook(book, e.currentTarget)}
                      aria-label={`Open ${book.title}`}
                      className="block w-full text-left"
                    >
                      <PhysicalBookVolume
                        ref={(el) => {
                          if (el) {
                            coverRefs.current.set(book.id, el);
                          } else {
                            coverRefs.current.delete(book.id);
                          }
                        }}
                        coverUrl={book.cover_url}
                        title={book.title}
                        category={book.type_name}
                        hidden={isCoverHidden}
                      />

                      <div className="mt-3.5 flex items-center justify-between gap-2 font-mono text-[11px] text-[#595279]">
                        <span className="font-semibold uppercase tracking-wider">
                          {book.type_name}
                        </span>
                        <span className="text-[#595279] tabular-nums">
                          Vol. {book.volume_number}
                          {book.release_year ? ` · ${book.release_year}` : ''}
                        </span>
                      </div>

                      <h2 className="mt-1 line-clamp-2 font-editorial text-xl font-semibold text-[#303242] group-hover:underline">
                        {book.title}
                      </h2>
                    </button>

                    <p className="mt-0.5 line-clamp-1 text-xs font-medium text-[#595279]">
                      {book.author}
                    </p>

                    {book.genres.length > 0 ? (
                      <p className="mt-1.5 line-clamp-1 text-[11px] text-[#4A4566]">
                        {book.genres.slice(0, 3).join(' · ')}
                      </p>
                    ) : null}

                    {book.isbn ? (
                      <p className="mt-1 font-mono text-[11px] text-[#595279]">
                        ISBN {book.isbn}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-3.5 space-y-2.5 border-t border-[#9884B7]/25 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <StockStatusChip
                        available={book.available_stock}
                        stock={book.stock}
                      />
                      <Link
                        to={`/books/${book.id}/preview`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#595279] hover:text-[#303242]"
                      >
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                        <span>Preview</span>
                      </Link>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full rounded-sm"
                      onClick={(e) => handleOpenBook(book, e.currentTarget)}
                    >
                      Open Book &amp; Borrow
                    </Button>
                  </div>
                </motion.article>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </>
      )}

      <InteractiveBookModal
        selected={selectedBook}
        onRequestClose={() => setSelectedBook(null)}
        onExitComplete={() => {
          setHiddenCoverBookId(null);
          lastTriggerRef.current?.focus();
        }}
        onBookUpdated={() => {
          void fetchCatalog();
        }}
      />
    </div>
  );
}
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, History, Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getMyTransactions } from '../../services/transactionService';
import {
  formatDate,
  getEffectiveStatus,
  isReturnedLate,
} from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type {
  TransactionDisplayStatus,
  TransactionWithRelations,
} from '../../types/database';
import { ShelfBookVolume } from '../../components/books/ShelfBookVolume';
import { BookCover } from '../../components/ui/BookCover';
import { Pagination } from '../../components/ui/Pagination';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const ARCHIVE_HEIGHTS = [
  'h-[164px] sm:h-[192px]',
  'h-[176px] sm:h-[206px]',
  'h-[158px] sm:h-[186px]',
  'h-[170px] sm:h-[198px]',
];

function getMonthYearLabel(tx: TransactionWithRelations): string {
  const raw = tx.borrowing_date ?? tx.created_at;
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00:00` : raw);
  if (Number.isNaN(parsed.getTime())) return 'Archive';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function BorrowingHistoryPage() {
  const { profile } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | TransactionDisplayStatus
  >('all');
  const [sortBy, setSortBy] = useState<
    'created_desc' | 'created_asc' | 'due_desc'
  >('created_desc');
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState<TransactionWithRelations[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTxId, setSelectedTxId] = useState<number>(0);

  const pageSize = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadHistory = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getMyTransactions(profile.id, {
        search: debouncedSearch,
        status: statusFilter,
        sortBy,
        page,
        pageSize,
      });
      setRecords(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setSelectedTxId((prev) =>
        result.data.some((tx) => tx.id === prev)
          ? prev
          : (result.data[0]?.id ?? 0)
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load borrowing history.'));
    } finally {
      setLoading(false);
    }
  }, [profile, debouncedSearch, statusFilter, sortBy, page]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const groupedArchives = useMemo(() => {
    const groups = new Map<string, TransactionWithRelations[]>();
    for (const tx of records) {
      const label = getMonthYearLabel(tx);
      const list = groups.get(label) ?? [];
      list.push(tx);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [records]);

  const activeRecord = useMemo(
    () => records.find((tx) => tx.id === selectedTxId) ?? records[0] ?? null,
    [records, selectedTxId]
  );

  return (
    <div className="space-y-8">
      <header className="border-b border-[#9884B7]/35 pb-5">
        <h1 className="font-editorial text-3xl font-semibold text-[#303242] sm:text-4xl">
          Borrowing History
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-[#595279]">
          A chronological archive of every volume you have requested, borrowed,
          or returned. Select a book to open its lending record.
        </p>
      </header>

      {/* Search & Custom LILLY Filter Controls */}
      <section className="grid gap-3 rounded-xl border border-[#9884B7]/40 bg-[#FCF7FD] p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="history-search"
            className="block text-xs font-semibold text-[#303242]"
          >
            Search Book Title, Author, or ISBN
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#595279]"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your past loans..."
              className="min-h-11 w-full rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] py-2 pr-3 pl-9 text-sm text-[#303242]"
            />
          </div>
        </div>

        <SelectDropdown
          id="history-status"
          label="Transaction Status"
          value={statusFilter}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'pending', label: 'Pending Review' },
            { value: 'borrowed', label: 'Borrowed' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'returned', label: 'Returned' },
            { value: 'rejected', label: 'Rejected' },
          ]}
          onChange={(val) => {
            setStatusFilter(val as 'all' | TransactionDisplayStatus);
            setPage(1);
          }}
        />

        <SelectDropdown
          id="history-sort"
          label="Sort Order"
          value={sortBy}
          options={[
            { value: 'created_desc', label: 'Newest First' },
            { value: 'created_asc', label: 'Oldest First' },
            { value: 'due_desc', label: 'Latest Due Date' },
          ]}
          onChange={(val) => {
            setSortBy(val as 'created_desc' | 'created_asc' | 'due_desc');
            setPage(1);
          }}
        />
      </section>

      {loading ? (
        <LoadingState label="Opening your borrowing archive..." />
      ) : error ? (
        <ErrorState
          title="Could not load archive"
          message={error}
          onRetry={() => {
            void loadHistory();
          }}
        />
      ) : records.length === 0 ? (
        /* Empty Archive State */
        <div className="rounded-xl border border-[#9884B7]/35 bg-[#FCF7FD] px-6 py-12 text-center">
          <div className="mx-auto max-w-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6C5E6]/65 text-[#595279]">
              <History className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#303242]">
              Your borrowing archive is empty
            </h2>
            <p className="mt-1.5 text-sm text-[#595279]">
              Previous borrowing records will appear here once you borrow or
              request books from the library.
            </p>
            <div
              aria-hidden="true"
              className="mx-auto mt-6 h-2 w-64 rounded-xs bg-[#595279]/75 shadow-[0_10px_18px_-8px_rgba(40,38,57,0.45)]"
            />
            <Link
              to="/student/catalog"
              className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#69699A] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#595279]"
            >
              <span>Discover Books</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            {/* Left: Chronological Archive Shelves */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${statusFilter}-${sortBy}-${debouncedSearch}-${page}`}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
                }
                transition={{ duration: 0.28, ease: BOOK_EASE }}
                className="space-y-8 lg:col-span-6"
              >
                {groupedArchives.map(([periodLabel, items]) => {
                  const selectedIdx = items.findIndex(
                    (tx) => tx.id === activeRecord?.id
                  );
                  return (
                    <div
                      key={periodLabel}
                      className="rounded-lg border border-[#9884B7]/30 bg-[#FCF7FD]/70 px-4 pt-5 pb-3 sm:px-6"
                    >
                      <h2 className="font-editorial text-xl font-semibold text-[#303242]">
                        {periodLabel}
                      </h2>
                      <div className="mt-4 flex flex-wrap items-end gap-5 sm:gap-6">
                        {items.map((tx, idx) => {
                          const isSelected = activeRecord?.id === tx.id;
                          const shiftDir: -1 | 0 | 1 =
                            selectedIdx === -1 || isSelected
                              ? 0
                              : idx < selectedIdx
                                ? -1
                                : 1;
                          return (
                            <ShelfBookVolume
                              key={tx.id}
                              title={tx.book?.title ?? 'Archived Volume'}
                              author={tx.book?.author ?? 'Unknown Author'}
                              category={tx.book?.type_name}
                              coverUrl={tx.book?.cover_url}
                              heightClass={
                                ARCHIVE_HEIGHTS[idx % ARCHIVE_HEIGHTS.length]!
                              }
                              isSelected={isSelected}
                              shiftDirection={shiftDir}
                              index={idx}
                              statusHint={formatDate(
                                tx.borrowing_date ?? tx.created_at
                              )}
                              onSelect={() => setSelectedTxId(tx.id)}
                            />
                          );
                        })}
                      </div>
                      <div
                        aria-hidden="true"
                        className="mt-3 h-2 rounded-xs border-t border-[#FCF7FD]/70 bg-[#595279]/85 shadow-[0_10px_18px_-6px_rgba(40,38,57,0.45)]"
                      />
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {/* Right: Open-Book Historical Borrowing Record */}
            <div className="lg:sticky lg:top-8 lg:col-span-6">
              {activeRecord ? (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeRecord.id}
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
                    transition={{ duration: 0.4, ease: BOOK_EASE }}
                    style={{ perspective: '1600px' }}
                  >
                    <div
                      className="relative overflow-hidden rounded-md border border-[#9884B7]/55 bg-[#282639] p-2 shadow-[0_28px_52px_-18px_rgba(40,38,57,0.58)]"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <div className="grid min-h-[360px] grid-cols-1 overflow-hidden rounded-sm border-x-[3px] border-[#E8DCEC] sm:grid-cols-2">
                        {/* Left Page: Cover & Volume Title */}
                        <div className="relative flex flex-col justify-between border-b border-[#9884B7]/35 bg-[#30243F] p-5 text-[#FCF7FD] sm:border-r sm:border-b-0">
                          <div className="mx-auto w-28 overflow-hidden rounded-xs border border-[#D8AFDC]/35 shadow-lg sm:w-32">
                            <BookCover
                              coverUrl={activeRecord.book?.cover_url}
                              title={activeRecord.book?.title ?? 'Book'}
                              category={activeRecord.book?.type_name}
                              className="aspect-[2/3] w-full"
                            />
                          </div>
                          <div className="mt-4">
                            <p className="text-xs text-[#D8AFDC]">
                              {activeRecord.book?.type_name ?? 'Volume'}
                            </p>
                            <h3 className="mt-1 font-editorial text-xl font-semibold leading-snug text-[#FCF7FD]">
                              {activeRecord.book?.title ?? 'Unknown Book'}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#E6C5E6]">
                              by {activeRecord.book?.author ?? 'Unknown Author'}
                            </p>
                          </div>
                        </div>

                        {/* Right Page: Warm Paper Archival Record */}
                        <div
                          className="relative flex flex-col justify-between p-5 text-[#303242]"
                          style={{
                            background:
                              'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                          }}
                        >
                          <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#282639]/18 to-transparent" />
                          <div className="relative z-10 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#595279]">
                                Archive Record
                              </span>
                              <StatusBadge
                                status={getEffectiveStatus(activeRecord)}
                                returnedLate={isReturnedLate(activeRecord)}
                              />
                            </div>

                            <dl className="divide-y divide-[#9884B7]/25 border-y border-[#9884B7]/25 text-xs">
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">
                                  Borrowing Date
                                </dt>
                                <dd className="font-semibold text-[#303242]">
                                  {formatDate(
                                    activeRecord.borrowing_date ??
                                      activeRecord.created_at
                                  )}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">
                                  Original Due Date
                                </dt>
                                <dd className="font-semibold text-[#303242]">
                                  {formatDate(activeRecord.due_date)}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">
                                  Actual Return Date
                                </dt>
                                <dd className="font-semibold text-[#303242]">
                                  {activeRecord.return_date
                                    ? formatDate(activeRecord.return_date)
                                    : activeRecord.status === 'rejected'
                                      ? 'Request rejected'
                                      : 'Not yet returned'}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          {activeRecord.book ? (
                            <div className="relative z-10 mt-5 flex flex-wrap gap-2 border-t border-[#9884B7]/25 pt-4">
                              <Link
                                to={`/student/books/${activeRecord.book.id}`}
                                className="inline-flex min-h-9 items-center rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] px-3 py-1.5 text-xs font-semibold text-[#303242] hover:bg-[#E6C5E6]/70"
                              >
                                View Details
                              </Link>
                              <Link
                                to={`/books/${activeRecord.book.id}/preview`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[#9884B7]/55 bg-[#FCF7FD] px-3 py-1.5 text-xs font-semibold text-[#303242] hover:bg-[#E6C5E6]/50"
                              >
                                <BookOpen
                                  className="h-3.5 w-3.5 text-[#595279]"
                                  aria-hidden="true"
                                />
                                <span>Read Preview</span>
                              </Link>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Page-Turn Sweep */}
                      {!prefersReducedMotion ? (
                        <motion.div
                          key={`archive-turn-${activeRecord.id}`}
                          aria-hidden="true"
                          initial={{ rotateY: 0, opacity: 0.95 }}
                          animate={{ rotateY: -164, opacity: 0 }}
                          transition={{ duration: 0.62, ease: BOOK_EASE }}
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

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

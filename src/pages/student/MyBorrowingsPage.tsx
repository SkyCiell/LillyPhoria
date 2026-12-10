import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  cancelBorrowRequest,
  getMyTransactions,
  returnBook,
} from '../../services/transactionService';
import {
  formatDate,
  getDaysDeltaFromDue,
  getEffectiveStatus,
} from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type { TransactionWithRelations } from '../../types/database';
import { ShelfBookVolume } from '../../components/books/ShelfBookVolume';
import { BookCover } from '../../components/ui/BookCover';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Pagination } from '../../components/ui/Pagination';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HEIGHT_VARIATIONS = [
  'h-[172px] sm:h-[204px]',
  'h-[186px] sm:h-[218px]',
  'h-[164px] sm:h-[196px]',
  'h-[178px] sm:h-[210px]',
];

export function MyBorrowingsPage() {
  const { profile } = useAuth();
  const toast = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'active' | 'pending' | 'borrowed' | 'overdue'
  >('active');
  const [sortBy, setSortBy] = useState<'due_asc' | 'created_desc'>('due_asc');
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState<TransactionWithRelations[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTxId, setSelectedTxId] = useState<number>(0);

  const [pendingAction, setPendingAction] = useState<{
    type: 'return' | 'cancel';
    tx: TransactionWithRelations;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const pageSize = 8;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadBorrowings = useCallback(async () => {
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
      setError(getErrorMessage(err, 'Failed to load your active borrowings.'));
    } finally {
      setLoading(false);
    }
  }, [profile, debouncedSearch, statusFilter, sortBy, page]);

  useEffect(() => {
    void loadBorrowings();
  }, [loadBorrowings]);

  const handleConfirm = async () => {
    if (!pendingAction) return;
    setBusy(true);
    try {
      if (pendingAction.type === 'return') {
        await returnBook(pendingAction.tx.id);
        toast.success(
          'Book returned',
          `"${pendingAction.tx.book?.title ?? 'Book'}" has been returned.`
        );
      } else {
        await cancelBorrowRequest(pendingAction.tx.id);
        toast.info('Request cancelled', 'Your pending request was removed.');
      }
      setPendingAction(null);
      await loadBorrowings();
    } catch (err) {
      toast.error('Operation failed', getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const activeBookTx = useMemo(
    () => records.find((tx) => tx.id === selectedTxId) ?? records[0] ?? null,
    [records, selectedTxId]
  );

  const summary = useMemo(() => {
    let borrowed = 0;
    let approaching = 0;
    let overdue = 0;
    let pending = 0;
    for (const tx of records) {
      const eff = getEffectiveStatus(tx);
      if (eff === 'pending') pending += 1;
      else if (eff === 'overdue') overdue += 1;
      else if (eff === 'borrowed') {
        borrowed += 1;
        const delta = getDaysDeltaFromDue(tx.due_date);
        if (delta >= 0 && delta <= 3) approaching += 1;
      }
    }
    return { borrowed, approaching, overdue, pending };
  }, [records]);

  const upcomingDueItems = useMemo(
    () =>
      records.filter((tx) => {
        const eff = getEffectiveStatus(tx);
        if (eff === 'overdue') return true;
        if (eff === 'borrowed') {
          const delta = getDaysDeltaFromDue(tx.due_date);
          return delta <= 5;
        }
        return false;
      }),
    [records]
  );

  const shelfRows = useMemo(() => {
    const rows: TransactionWithRelations[][] = [];
    for (let i = 0; i < records.length; i += 4) {
      rows.push(records.slice(i, i + 4));
    }
    return rows;
  }, [records]);

  const renderRemainingLabel = (tx: TransactionWithRelations) => {
    const eff = getEffectiveStatus(tx);
    if (eff === 'pending') return 'Awaiting librarian verification';
    if (eff === 'returned') return 'Returned to archive';
    const delta = getDaysDeltaFromDue(tx.due_date);
    if (delta < 0) {
      return `${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'day' : 'days'} overdue`;
    }
    if (delta === 0) return 'Due today';
    return `${delta} ${delta === 1 ? 'day' : 'days'} remaining`;
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header + Compact Borrowing Overview */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#9884B7]/35 pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#303242] sm:text-4xl">
            My Borrowings
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-[#595279]">
            Select any volume on your loan shelf to inspect its borrowing
            window, return deadline, or record its return.
          </p>
        </div>

        <dl className="flex flex-wrap gap-6 text-xs text-[#595279]">
          <div>
            <dt className="font-medium">Borrowed</dt>
            <dd className="mt-0.5 font-editorial text-2xl font-semibold text-[#303242] tabular-nums">
              {summary.borrowed}
            </dd>
          </div>
          <div>
            <dt className="font-medium">Due Soon</dt>
            <dd className="mt-0.5 font-editorial text-2xl font-semibold text-[#69699A] tabular-nums">
              {summary.approaching}
            </dd>
          </div>
          <div>
            <dt className="font-medium">Overdue</dt>
            <dd className="mt-0.5 font-editorial text-2xl font-semibold text-[#8F1D3A] tabular-nums">
              {summary.overdue}
            </dd>
          </div>
          <div>
            <dt className="font-medium">Pending</dt>
            <dd className="mt-0.5 font-editorial text-2xl font-semibold text-[#595279] tabular-nums">
              {summary.pending}
            </dd>
          </div>
        </dl>
      </header>

      {/* Search & Custom LILLY Filter Controls */}
      <section className="grid gap-3 rounded-xl border border-[#9884B7]/40 bg-[#FCF7FD] p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="my-borrow-search"
            className="block text-xs font-semibold text-[#303242]"
          >
            Search Active Books
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#595279]"
              aria-hidden="true"
            />
            <input
              id="my-borrow-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title, author, or ISBN..."
              className="min-h-11 w-full rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] py-2 pr-3 pl-9 text-sm text-[#303242]"
            />
          </div>
        </div>

        <SelectDropdown
          id="my-borrow-status"
          label="Filter Status"
          value={statusFilter}
          options={[
            { value: 'active', label: 'All Active (Pending & Borrowed)' },
            { value: 'pending', label: 'Pending Review' },
            { value: 'borrowed', label: 'Currently Borrowed' },
            { value: 'overdue', label: 'Overdue Only' },
          ]}
          onChange={(val) => {
            setStatusFilter(
              val as 'active' | 'pending' | 'borrowed' | 'overdue'
            );
            setPage(1);
          }}
        />

        <SelectDropdown
          id="my-borrow-sort"
          label="Sort Order"
          value={sortBy}
          options={[
            { value: 'due_asc', label: 'Nearest Due Date' },
            { value: 'created_desc', label: 'Recently Requested' },
          ]}
          onChange={(val) => {
            setSortBy(val as 'due_asc' | 'created_desc');
            setPage(1);
          }}
        />
      </section>

      {/* Dedicated Upcoming Due Dates Strip */}
      {!loading && !error && upcomingDueItems.length > 0 ? (
        <section
          aria-label="Upcoming due dates"
          className="rounded-xl border border-[#9884B7]/40 bg-[#FCF7FD] px-5 py-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#595279]">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            <span>Upcoming &amp; Overdue Deadlines</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {upcomingDueItems.map((tx) => {
              const eff = getEffectiveStatus(tx);
              const isSelected = activeBookTx?.id === tx.id;
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTxId(tx.id)}
                  className={`rounded-md border px-3 py-1.5 text-left text-xs transition-colors ${
                    isSelected
                      ? 'border-[#595279] bg-[#E6C5E6]/65 text-[#303242]'
                      : eff === 'overdue'
                        ? 'border-[#8F1D3A]/35 bg-[#FCE7EC]/75 text-[#8F1D3A] hover:bg-[#FCE7EC]'
                        : 'border-[#9884B7]/45 bg-[#F7EAF7] text-[#303242] hover:bg-[#E6C5E6]/45'
                  }`}
                >
                  <span className="font-semibold">
                    {tx.book?.title ?? 'Book'}
                  </span>{' '}
                  <span className="text-[#595279]">
                    · {renderRemainingLabel(tx)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {loading ? (
        <LoadingState label="Arranging your borrowed books..." />
      ) : error ? (
        <ErrorState
          title="Could not load borrowings"
          message={error}
          onRetry={() => {
            void loadBorrowings();
          }}
        />
      ) : records.length === 0 ? (
        /* Empty Bookshelf State */
        <div className="rounded-xl border border-[#9884B7]/35 bg-[#FCF7FD] px-6 py-12 text-center">
          <div className="mx-auto max-w-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6C5E6]/65 text-[#595279]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#303242]">
              Your loan shelf is empty
            </h2>
            <p className="mt-1.5 text-sm text-[#595279]">
              You have no active loans or pending requests matching this filter.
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
            {/* Left: Physical Borrowed Bookshelf */}
            <div className="space-y-8 lg:col-span-6">
              {shelfRows.map((row, rowIdx) => {
                const selectedIdx = row.findIndex(
                  (tx) => tx.id === activeBookTx?.id
                );
                return (
                  <div
                    key={rowIdx}
                    className="rounded-lg border border-[#9884B7]/30 bg-[#FCF7FD]/70 px-4 pt-6 pb-3 sm:px-6"
                  >
                    <div className="flex flex-wrap items-end justify-center gap-5 sm:flex-nowrap sm:justify-around sm:gap-6">
                      {row.map((tx, colIdx) => {
                        const globalIdx = rowIdx * 4 + colIdx;
                        const isSelected = activeBookTx?.id === tx.id;
                        const shiftDir: -1 | 0 | 1 =
                          selectedIdx === -1 || isSelected
                            ? 0
                            : colIdx < selectedIdx
                              ? -1
                              : 1;
                        return (
                          <ShelfBookVolume
                            key={tx.id}
                            title={tx.book?.title ?? 'Borrowed Volume'}
                            author={tx.book?.author ?? 'Unknown Author'}
                            category={tx.book?.type_name}
                            coverUrl={tx.book?.cover_url}
                            heightClass={
                              HEIGHT_VARIATIONS[
                                globalIdx % HEIGHT_VARIATIONS.length
                              ]!
                            }
                            isSelected={isSelected}
                            shiftDirection={shiftDir}
                            index={globalIdx}
                            statusHint={renderRemainingLabel(tx)}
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
            </div>

            {/* Right: Open-Book Borrowing Presentation */}
            <div className="lg:sticky lg:top-8 lg:col-span-6">
              {activeBookTx ? (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBookTx.id}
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
                        {/* Left Page: Book Cover & Identity */}
                        <div className="relative flex flex-col justify-between border-b border-[#9884B7]/35 bg-[#30243F] p-5 text-[#FCF7FD] sm:border-r sm:border-b-0">
                          <div className="mx-auto w-28 overflow-hidden rounded-xs border border-[#D8AFDC]/35 shadow-lg sm:w-32">
                            <BookCover
                              coverUrl={activeBookTx.book?.cover_url}
                              title={activeBookTx.book?.title ?? 'Book'}
                              category={activeBookTx.book?.type_name}
                              className="aspect-[2/3] w-full"
                            />
                          </div>
                          <div className="mt-4">
                            <p className="text-xs text-[#D8AFDC]">
                              {activeBookTx.book?.type_name ?? 'Volume'}
                            </p>
                            <h2 className="mt-1 font-editorial text-xl font-semibold leading-snug text-[#FCF7FD]">
                              {activeBookTx.book?.title ?? 'Unknown Book'}
                            </h2>
                            <p className="mt-0.5 text-xs text-[#E6C5E6]">
                              by {activeBookTx.book?.author ?? 'Unknown Author'}
                            </p>
                          </div>
                        </div>

                        {/* Right Page: Warm Paper Borrowing Record & Actions */}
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
                              <StatusBadge
                                status={getEffectiveStatus(activeBookTx)}
                              />
                              <span className="text-xs font-semibold text-[#595279]">
                                {renderRemainingLabel(activeBookTx)}
                              </span>
                            </div>

                            <dl className="divide-y divide-[#9884B7]/25 border-y border-[#9884B7]/25 text-xs">
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">
                                  Borrowing Date
                                </dt>
                                <dd className="font-semibold text-[#303242]">
                                  {formatDate(activeBookTx.borrowing_date)}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">Due Date</dt>
                                <dd className="font-semibold text-[#303242]">
                                  {formatDate(activeBookTx.due_date)}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 py-2.5">
                                <dt className="text-[#595279]">ISBN</dt>
                                <dd className="font-mono font-medium text-[#303242]">
                                  {activeBookTx.book?.isbn ?? 'Not assigned'}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <div className="relative z-10 mt-5 space-y-2.5 border-t border-[#9884B7]/25 pt-4">
                            {activeBookTx.book ? (
                              <div className="flex flex-wrap gap-2">
                                <Link
                                  to={`/student/books/${activeBookTx.book.id}`}
                                  className="inline-flex min-h-9 items-center rounded-md border border-[#9884B7]/55 bg-[#F7EAF7] px-3 py-1.5 text-xs font-semibold text-[#303242] hover:bg-[#E6C5E6]/70"
                                >
                                  View Details
                                </Link>
                                <Link
                                  to={`/books/${activeBookTx.book.id}/preview`}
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

                            {activeBookTx.status === 'borrowed' ? (
                              <Button
                                variant="primary"
                                size="sm"
                                className="w-full"
                                icon={<RotateCcw className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  setPendingAction({
                                    type: 'return',
                                    tx: activeBookTx,
                                  })
                                }
                              >
                                Return Book
                              </Button>
                            ) : activeBookTx.status === 'pending' ? (
                              <Button
                                variant="danger"
                                size="sm"
                                className="w-full"
                                icon={<XCircle className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  setPendingAction({
                                    type: 'cancel',
                                    tx: activeBookTx,
                                  })
                                }
                              >
                                Cancel Request
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Page-Turn Sweep */}
                      {!prefersReducedMotion ? (
                        <motion.div
                          key={`loan-turn-${activeBookTx.id}`}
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

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirm}
        loading={busy}
        variant={pendingAction?.type === 'cancel' ? 'danger' : 'primary'}
        title={
          pendingAction?.type === 'return'
            ? 'Confirm Book Return'
            : 'Cancel Borrow Request'
        }
        message={
          pendingAction?.type === 'return'
            ? `Record return of "${pendingAction.tx.book?.title ?? 'this book'}"?`
            : `Remove pending borrow request for "${pendingAction?.tx.book?.title ?? 'this book'}"?`
        }
        confirmLabel={
          pendingAction?.type === 'return' ? 'Confirm Return' : 'Cancel Request'
        }
      />
    </div>
  );
}

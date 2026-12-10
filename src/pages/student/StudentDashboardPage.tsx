import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getBookPassages } from '../../data/bookQuotations';
import { getCatalogMetadata, listBooks } from '../../services/bookService';
import {
  cancelBorrowRequest,
  getMyTransactions,
  returnBook,
} from '../../services/transactionService';
import { formatDate, getDaysDeltaFromDue, getEffectiveStatus } from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type { Book, Genre, TransactionWithRelations } from '../../types/database';
import { ContinueReadingShelf } from '../../components/books/ContinueReadingShelf';
import {
  InteractiveBookModal,
  type SelectedBookPayload,
} from '../../components/books/InteractiveBookModal';
import { PersonalBookshelfCabinet } from '../../components/books/PersonalBookshelfCabinet';
import { Button } from '../../components/ui/Button';
import { BookCover } from '../../components/ui/BookCover';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudentDashboardPage() {
  const { profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeLoans, setActiveLoans] = useState<TransactionWithRelations[]>([]);
  const [totalHistoryCount, setTotalHistoryCount] = useState(0);
  const [featuredBooks, setFeaturedBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [passageIdx, setPassageIdx] = useState(0);

  const [pendingAction, setPendingAction] = useState<{
    type: 'return' | 'cancel';
    tx: TransactionWithRelations;
  } | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

  const [selectedBook, setSelectedBook] = useState<SelectedBookPayload | null>(
    null
  );
  const [hiddenCoverBookId, setHiddenCoverBookId] = useState<number | null>(
    null
  );
  const coverRefs = useRef(new Map<number, HTMLDivElement | null>());
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const [activeRes, allRes, booksRes, metaRes] = await Promise.all([
        getMyTransactions(profile.id, {
          status: 'active',
          sortBy: 'due_asc',
          pageSize: 8,
        }),
        getMyTransactions(profile.id, { status: 'all', pageSize: 1 }),
        listBooks({
          availability: 'all',
          sortBy: 'newest',
          pageSize: 12,
        }),
        getCatalogMetadata().catch(() => null),
      ]);

      setActiveLoans(activeRes.data);
      setTotalHistoryCount(allRes.total);
      setFeaturedBooks(booksRes.data);
      if (metaRes?.genres) {
        setGenres(metaRes.genres.slice(0, 10));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your reading room overview.'));
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleOpenBook = (book: Book, triggerEl: HTMLButtonElement | null) => {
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

  const handleCatalogSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    navigate(
      trimmed
        ? `/student/catalog?search=${encodeURIComponent(trimmed)}`
        : '/student/catalog'
    );
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setSubmittingAction(true);
    try {
      if (pendingAction.type === 'return') {
        await returnBook(pendingAction.tx.id);
        toast.success(
          'Book returned',
          `"${pendingAction.tx.book?.title ?? 'Book'}" has been returned and stock restored.`
        );
      } else {
        await cancelBorrowRequest(pendingAction.tx.id);
        toast.info(
          'Request cancelled',
          `Pending request for "${pendingAction.tx.book?.title ?? 'Book'}" was removed.`
        );
      }
      setPendingAction(null);
      await loadDashboard();
    } catch (err) {
      toast.error('Action failed', getErrorMessage(err));
    } finally {
      setSubmittingAction(false);
    }
  };

  const spotlightBook = featuredBooks[0] ?? null;
  const spotlightPassages = useMemo(
    () => (spotlightBook ? getBookPassages(spotlightBook) : []),
    [spotlightBook]
  );
  const currentPassage =
    spotlightPassages.length > 0
      ? spotlightPassages[passageIdx % spotlightPassages.length]
      : null;

  if (loading) {
    return <LoadingState label="Preparing your reading room..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load student dashboard"
        message={error}
        onRetry={() => {
          void loadDashboard();
        }}
      />
    );
  }

  const overdueLoans = activeLoans.filter(
    (tx) => getEffectiveStatus(tx) === 'overdue'
  );
  const borrowedCount = activeLoans.filter(
    (tx) =>
      getEffectiveStatus(tx) === 'borrowed' ||
      getEffectiveStatus(tx) === 'overdue'
  ).length;

  return (
    <div className="space-y-10">
      {/* 1. Personalized Welcome & Literary Passage */}
      <section className="dark-panel rounded-xl border border-[#9884B7]/35 bg-[#282639] p-6 text-[#FCF7FD] sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <h1 className="font-editorial text-3xl font-semibold leading-tight text-[#FCF7FD] sm:text-5xl">
              Welcome back, {profile?.full_name}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#E6C5E6]/90">
              Your personal shelves are ready. Explore your holdings below or
              search the full catalog.
            </p>

            <form
              onSubmit={handleCatalogSearch}
              className="mt-5 flex flex-col gap-2.5 sm:flex-row"
            >
              <label htmlFor="dashboard-search" className="sr-only">
                Search catalog
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#D8AFDC]"
                  aria-hidden="true"
                />
                <input
                  id="dashboard-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search title, series, author, or ISBN..."
                  className="min-h-11 w-full rounded-lg border border-[#9884B7]/50 bg-[#393650] py-2.5 pr-4 pl-10 text-sm text-[#FCF7FD] placeholder:text-[#B7A5D3]/75 focus:border-[#D8AFDC]"
                />
              </div>
              <Button type="submit" variant="secondary">
                Search Catalog
              </Button>
            </form>
          </div>

          {/* Open-Page Literary Discovery */}
          {spotlightBook && currentPassage ? (
            <div className="overflow-hidden rounded-md border border-[#9884B7]/45 bg-[#30243F] p-1.5 shadow-[0_20px_40px_-16px_rgba(16,12,24,0.7)]">
              <div className="grid grid-cols-1 overflow-hidden rounded-sm sm:grid-cols-[0.42fr_0.58fr]">
                <div className="flex items-center justify-center border-b border-[#9884B7]/30 bg-[#30243F] p-3.5 sm:border-r sm:border-b-0">
                  <Link
                    to={`/books/${spotlightBook.id}/preview`}
                    className="w-20 overflow-hidden rounded-xs border border-[#D8AFDC]/35 shadow-md transition-transform duration-200 hover:-translate-y-1"
                  >
                    <BookCover
                      coverUrl={spotlightBook.cover_url}
                      title={spotlightBook.title}
                      category={spotlightBook.type_name}
                      className="aspect-[2/3] w-full"
                    />
                  </Link>
                </div>
                <div
                  className="flex flex-col justify-between p-4 text-[#303242]"
                  style={{
                    background:
                      'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${spotlightBook.id}-${passageIdx}`}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 5 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }
                      }
                      transition={{ duration: 0.28 }}
                    >
                      <p className="text-[11px] font-medium text-[#595279]">
                        {currentPassage.noteKind}
                      </p>
                      <blockquote className="mt-1.5 line-clamp-3 font-editorial text-sm italic leading-relaxed text-[#303242]">
                        {currentPassage.text}
                      </blockquote>
                      <p className="mt-2 truncate text-[11px] font-semibold text-[#595279]">
                        {spotlightBook.title} — {spotlightBook.author}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {spotlightPassages.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPassageIdx((prev) => (prev + 1) % spotlightPassages.length)
                      }
                      className="mt-2.5 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-[#595279] underline decoration-[#9884B7]/70 underline-offset-4 hover:text-[#303242]"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Another passage</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Overdue Alert */}
      {overdueLoans.length > 0 ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-lg border border-[#8F1D3A]/35 bg-[#FCE7EC] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#8F1D3A]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#8F1D3A]">
                You have {overdueLoans.length} overdue{' '}
                {overdueLoans.length === 1 ? 'book' : 'books'} past due date
              </p>
              <p className="text-xs text-[#6B1D36]">
                Please return overdue books promptly to restore availability for
                other students.
              </p>
            </div>
          </div>
          <Link
            to="/student/borrowings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#8F1D3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#70162D]"
          >
            Resolve Overdue
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* 2. Centerpiece: Interactive 3D Multi-Compartment Bookshelf */}
      <PersonalBookshelfCabinet
        books={featuredBooks}
        activeLoans={activeLoans}
        genres={genres}
        hiddenCoverBookId={hiddenCoverBookId}
        coverRefs={coverRefs}
        onOpenBook={handleOpenBook}
      />

      {/* 3. Continue Reading (Real Saved Reading Progress) */}
      <ContinueReadingShelf books={featuredBooks} />

      {/* 4. Compact Library Activity & Active Loans */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 border-b border-[#9884B7]/30 pb-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
              Library Activity
            </h2>
            <p className="text-xs text-[#595279]">
              {borrowedCount} active {borrowedCount === 1 ? 'loan' : 'loans'} ·{' '}
              {totalHistoryCount} total recorded{' '}
              {totalHistoryCount === 1 ? 'transaction' : 'transactions'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#595279]">
            <Link
              to="/student/borrowings"
              className="inline-flex items-center gap-1 hover:text-[#303242]"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>My Borrowings</span>
            </Link>
            <Link
              to="/student/history"
              className="inline-flex items-center gap-1 hover:text-[#303242]"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History</span>
            </Link>
            <Link
              to="/student/profile"
              className="inline-flex items-center gap-1 hover:text-[#303242]"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Account</span>
            </Link>
          </div>
        </div>

        {activeLoans.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No active loans or pending requests"
            description="Select any available book from your shelves above to preview or borrow."
            action={
              <Link
                to="/student/catalog"
                className="inline-flex min-h-10 items-center rounded-lg bg-[#69699A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#595279]"
              >
                Explore Catalog
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[#9884B7]/30 border-y border-[#9884B7]/30 bg-[#FCF7FD]/60">
            {activeLoans.map((tx) => {
              const effectiveStatus = getEffectiveStatus(tx);
              const delta = getDaysDeltaFromDue(tx.due_date);

              return (
                <article
                  key={tx.id}
                  className="flex flex-col justify-between gap-4 px-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 shrink-0 overflow-hidden rounded-xs border border-[#9884B7]/40 shadow-sm">
                      <BookCover
                        coverUrl={tx.book?.cover_url}
                        title={tx.book?.title ?? 'Book'}
                        category={tx.book?.type_name}
                        className="aspect-[2/3] w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <StatusBadge status={effectiveStatus} />
                      <h3 className="mt-1 truncate font-editorial text-xl font-semibold text-[#303242]">
                        {tx.book?.title ?? 'Unknown Book'}
                      </h3>
                      <p className="text-xs text-[#595279]">
                        Due {formatDate(tx.due_date)}
                        {tx.status === 'borrowed'
                          ? delta < 0
                            ? ` (${Math.abs(delta)}d overdue)`
                            : ` (${delta}d remaining)`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {tx.book ? (
                      <Link
                        to={`/books/${tx.book.id}/preview`}
                        className="inline-flex min-h-9 items-center rounded-md border border-[#9884B7]/45 bg-[#F7EAF7] px-3 py-1.5 text-xs font-semibold text-[#303242] hover:bg-[#E6C5E6]/70"
                      >
                        Read Preview
                      </Link>
                    ) : null}

                    {tx.status === 'borrowed' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<RotateCcw className="h-3.5 w-3.5" />}
                        onClick={() => setPendingAction({ type: 'return', tx })}
                      >
                        Return Book
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        icon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() => setPendingAction({ type: 'cancel', tx })}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <InteractiveBookModal
        selected={selectedBook}
        onRequestClose={() => setSelectedBook(null)}
        onExitComplete={() => {
          setHiddenCoverBookId(null);
          lastTriggerRef.current?.focus();
        }}
        onBookUpdated={() => {
          void loadDashboard();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        loading={submittingAction}
        variant={pendingAction?.type === 'cancel' ? 'danger' : 'primary'}
        title={
          pendingAction?.type === 'return'
            ? 'Confirm Book Return'
            : 'Cancel Borrow Request'
        }
        message={
          pendingAction?.type === 'return'
            ? `Record the return of "${pendingAction.tx.book?.title ?? 'this book'}"? Its available shelf stock will be restored immediately.`
            : `Withdraw your pending borrow request for "${pendingAction?.tx.book?.title ?? 'this book'}"?`
        }
        confirmLabel={
          pendingAction?.type === 'return' ? 'Confirm Return' : 'Cancel Request'
        }
      />
    </div>
  );
}

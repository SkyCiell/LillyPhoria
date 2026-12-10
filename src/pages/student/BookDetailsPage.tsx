import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getBookById, listBooks } from '../../services/bookService';
import {
  getReadingProgress,
  listNovelChapters,
} from '../../services/chapterService';
import {
  cancelBorrowRequest,
  getUserActiveTransactionForBook,
  requestBorrow,
  returnBook,
} from '../../services/transactionService';
import {
  formatDate,
  getDefaultDueDateInput,
  getEffectiveStatus,
  toDateInputValue,
} from '../../lib/date';
import { borrowRequestSchema, type BorrowRequestValues } from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import type { Book, Chapter, ReadingProgress, Transaction } from '../../types/database';
import { LilyHairlineDivider } from '../../components/ui/BookCover';
import { NovelTableOfContents } from '../../components/books/NovelTableOfContents';
import { PhysicalBookVolume } from '../../components/books/PhysicalBookVolume';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { QuantitySelector } from '../../components/ui/QuantitySelector';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge, StockStatusChip } from '../../components/ui/StatusBadge';

export function BookDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const toast = useToast();

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [readingProgress, setReadingProgress] = useState<ReadingProgress | null>(null);
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([]);
  const [activeTx, setActiveTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'return' | 'cancel' | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const todayDate = toDateInputValue(new Date());
  const minDate = toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const maxDate = toDateInputValue(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BorrowRequestValues>({
    resolver: zodResolver(borrowRequestSchema),
    defaultValues: {
      borrowingDate: todayDate,
      dueDate: getDefaultDueDateInput(7),
      quantity: 1,
    },
  });

  const watchedBorrowingDate = watch('borrowingDate');
  const watchedQuantity = watch('quantity');

  const dynamicDueBounds = useMemo(() => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(watchedBorrowingDate)
      ? new Date(`${watchedBorrowingDate}T00:00:00`)
      : new Date();
    if (Number.isNaN(base.getTime())) {
      return { min: minDate, max: maxDate };
    }
    const minObj = new Date(base);
    minObj.setDate(minObj.getDate() + 1);
    const maxObj = new Date(base);
    maxObj.setDate(maxObj.getDate() + 30);
    return {
      min: toDateInputValue(minObj),
      max: toDateInputValue(maxObj),
    };
  }, [watchedBorrowingDate, minDate, maxDate]);

  const loadBookDetails = useCallback(async () => {
    if (!id || !profile) return;
    setLoading(true);
    setError(null);
    try {
      const [bookData, txData, chaptersRes, progressData] = await Promise.all([
        getBookById(id),
        getUserActiveTransactionForBook(profile.id, id),
        listNovelChapters(Number(id)).catch(() => ({ data: [], total: 0 })),
        getReadingProgress(Number(id)).catch(() => null),
      ]);
      setBook(bookData);
      setActiveTx(txData);
      setChapters(chaptersRes.data);
      setReadingProgress(progressData);
      const relatedRes = await listBooks({ pageSize: 8 }).catch(() => null);
      if (relatedRes?.data) {
        const others = relatedRes.data.filter((b) => b.id !== bookData.id);
        const prioritized = [
          ...others.filter(
            (b) =>
              (bookData.series_id && b.series_id === bookData.series_id) ||
              b.author === bookData.author ||
              b.type_id === bookData.type_id
          ),
          ...others.filter(
            (b) =>
              !(bookData.series_id && b.series_id === bookData.series_id) &&
              b.author !== bookData.author &&
              b.type_id !== bookData.type_id
          ),
        ];
        setRelatedBooks(prioritized.slice(0, 4));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not retrieve book details.'));
    } finally {
      setLoading(false);
    }
  }, [id, profile]);

  useEffect(() => {
    void loadBookDetails();
  }, [loadBookDetails]);

  const onRequestBorrow = async (values: BorrowRequestValues) => {
    if (!book) return;
    try {
      await requestBorrow(book.id, values.dueDate);
      toast.success(
        'Borrow request submitted',
        `Your request for "${book.title}" is now pending librarian verification.`
      );
      await loadBookDetails();
    } catch (err) {
      toast.error('Request rejected', getErrorMessage(err));
    }
  };

  const handleConfirmTxAction = async () => {
    if (!activeTx || !confirmMode) return;
    setActionBusy(true);
    try {
      if (confirmMode === 'return') {
        await returnBook(activeTx.id);
        toast.success(
          'Book returned',
          `"${book?.title ?? 'Book'}" has been returned and shelf stock restored.`
        );
      } else {
        await cancelBorrowRequest(activeTx.id);
        toast.info(
          'Request cancelled',
          'Your pending borrow request has been withdrawn.'
        );
      }
      setConfirmMode(null);
      await loadBookDetails();
    } catch (err) {
      toast.error('Action failed', getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return <LoadingState label="Fetching book record..." />;
  }

  if (error || !book) {
    return (
      <div className="space-y-4">
        <Link
          to="/student/catalog"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#62427F] hover:text-[#30243F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Catalog
        </Link>
        <ErrorState
          title="Book unavailable"
          message={error ?? 'Book record was not found.'}
          onRetry={() => {
            void loadBookDetails();
          }}
        />
      </div>
    );
  }

  const effectiveTxStatus = activeTx ? getEffectiveStatus(activeTx) : null;

  return (
    <div className="space-y-8">
      <Link
        to="/student/catalog"
        className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#595279] hover:text-[#303242]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Book Catalog
      </Link>

      <div className="paper-folio grid gap-8 rounded-sm border border-[#9884B7]/35 p-5 sm:p-8 lg:grid-cols-[260px_1fr]">
        <div>
          <PhysicalBookVolume
            coverUrl={book.cover_url}
            title={book.title}
            category={book.type_name}
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StockStatusChip
              available={book.available_stock}
              stock={book.stock}
            />
            {book.age_rating ? (
              <span className="rounded-xs border border-[#9884B7]/40 bg-[#F7EAF7] px-2.5 py-1 font-mono text-xs font-semibold text-[#303242]">
                Rated {book.age_rating}
              </span>
            ) : null}
          </div>

          <Link
            to={`/books/${book.id}/preview`}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm border border-[#9884B7]/55 bg-[#FCF7FD] px-4 py-2.5 text-sm font-semibold text-[#303242] transition-colors hover:bg-[#EFE1F4]"
          >
            <BookOpen className="h-4 w-4 text-[#595279]" aria-hidden="true" />
            <span>Read Preview</span>
          </Link>
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div>
            <p className="text-xs font-medium text-[#595279]">
              {book.type_name}
              {book.series_title
                ? ` · ${book.series_title} (Vol. ${book.volume_number})`
                : ` · Vol. ${book.volume_number}`}
            </p>
            <h1 className="mt-1.5 font-editorial text-3xl font-semibold text-[#303242] sm:text-4xl">
              {book.title}
            </h1>
            <p className="mt-1 text-base font-medium text-[#595279]">
              by {book.author}
              {book.illustrator ? ` (Illustrated by ${book.illustrator})` : ''}
            </p>

            {book.genres.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {book.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-xs border border-[#9884B7]/35 bg-[#F7EAF7] px-2.5 py-0.5 text-xs font-medium text-[#4A4566]"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : null}

            <LilyHairlineDivider className="my-5" />

            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-[#595279]">ISBN</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#303242]">
                  {book.isbn ?? 'Not assigned'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#595279]">
                  Publisher
                </dt>
                <dd className="mt-1 font-medium text-[#303242]">
                  {book.publisher ?? 'Not listed'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#595279]">
                  Release Year
                </dt>
                <dd className="mt-1 font-mono font-medium text-[#303242] tabular-nums">
                  {book.release_year ?? 'Not listed'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#595279]">
                  Chapters
                </dt>
                <dd className="mt-1 font-mono font-medium text-[#303242] tabular-nums">
                  {chapters.length}{' '}
                  {chapters.length === 1 ? 'Chapter' : 'Chapters'}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
                Synopsis
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A4566]">
                {book.synopsis || 'No synopsis has been recorded for this volume.'}
              </p>
            </div>
          </div>

          <div className="rounded-sm border border-[#9884B7]/35 bg-[#F7EAF7] p-5">
            {activeTx && effectiveTxStatus ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={effectiveTxStatus} />
                    <span className="text-sm font-semibold text-[#303242]">
                      Active circulation record
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#595279] tabular-nums">
                    Due {formatDate(activeTx.due_date)}
                  </span>
                </div>

                {activeTx.status === 'pending' ? (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-sm leading-relaxed text-[#4A4566]">
                      Your borrow request was submitted on{' '}
                      {formatDate(activeTx.borrowing_date)} and awaits librarian
                      approval.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<XCircle className="h-4 w-4" />}
                      onClick={() => setConfirmMode('cancel')}
                    >
                      Cancel Request
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-sm leading-relaxed text-[#4A4566]">
                      You currently hold a borrowed copy of this volume. Return it
                      when finished so other students may request it.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<RotateCcw className="h-4 w-4" />}
                      onClick={() => setConfirmMode('return')}
                    >
                      Return Book Now
                    </Button>
                  </div>
                )}
              </div>
            ) : book.available_stock <= 0 ? (
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-[#8F1D3A]">
                  Currently Out of Stock
                </p>
                <p className="text-xs text-[#4A4566]">
                  All {book.stock} copies of this volume are currently checked out.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  void handleSubmit(onRequestBorrow)(e);
                }}
                noValidate
                className="space-y-4"
              >
                <div className="flex items-center gap-2">
                  <CalendarClock
                    className="h-4 w-4 text-[#595279]"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-[#303242]">
                    Request Borrowing Window
                  </h3>
                </div>

                {profile ? (
                  <div className="grid gap-2 rounded-sm border border-[#9884B7]/30 bg-[#FCF7FD]/80 px-3 py-2 text-xs text-[#4A4566] sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-[#303242]">
                        Borrower:
                      </span>{' '}
                      {profile.full_name}
                      {profile.student_number
                        ? ` (${profile.student_number})`
                        : ''}
                    </div>
                    <div className="truncate">
                      <span className="font-semibold text-[#303242]">
                        Email:
                      </span>{' '}
                      {profile.email}
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="borrow-start-date"
                      className="block text-xs font-semibold text-[#303242]"
                    >
                      Borrowing Date
                    </label>
                    <input
                      id="borrow-start-date"
                      type="date"
                      min={todayDate}
                      max={todayDate}
                      className="mt-1.5 min-h-11 w-full rounded-sm border border-[#9884B7]/50 bg-[#FCF7FD] px-3 py-2 text-sm text-[#303242]"
                      {...register('borrowingDate')}
                    />
                    {errors.borrowingDate ? (
                      <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                        {errors.borrowingDate.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="borrow-due-date"
                      className="block text-xs font-semibold text-[#303242]"
                    >
                      Return Due Date (up to 30 days)
                    </label>
                    <input
                      id="borrow-due-date"
                      type="date"
                      min={dynamicDueBounds.min}
                      max={dynamicDueBounds.max}
                      className="mt-1.5 min-h-11 w-full rounded-sm border border-[#9884B7]/50 bg-[#FCF7FD] px-3 py-2 text-sm text-[#303242]"
                      {...register('dueDate')}
                    />
                    {errors.dueDate ? (
                      <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                        {errors.dueDate.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <QuantitySelector
                    id="borrow-quantity"
                    label="Quantity"
                    value={Number(watchedQuantity) || 1}
                    min={1}
                    max={Math.min(1, book.available_stock)}
                    helperText={`1 copy per active loan (${book.available_stock} available)`}
                    error={errors.quantity?.message}
                    onChange={(nextQty) =>
                      setValue('quantity', nextQty, { shouldValidate: true })
                    }
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    loading={isSubmitting}
                    icon={<BookOpen className="h-4 w-4" />}
                  >
                    Submit Borrow Request
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Novel Table of Contents (Two-Page Book Spread) */}
      <NovelTableOfContents
        novelId={book.id}
        novelTitle={book.title}
        novelAuthor={book.author}
        chapters={chapters}
        progress={readingProgress}
      />

      {/* Other Volumes & Related Books */}
      {relatedBooks.length > 0 ? (
        <section className="space-y-5 pt-4">
          <div className="flex items-end justify-between border-b border-[#9884B7]/25 pb-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
                Other Volumes &amp; Related Editions
              </h2>
              <p className="text-xs text-[#595279]">
                Continue exploring related series entries and formats on the shelves.
              </p>
            </div>
            <Link
              to="/student/catalog"
              className="text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
            >
              Browse catalog
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedBooks.map((item) => (
              <Link
                key={item.id}
                to={`/student/books/${item.id}`}
                className="group flex flex-col text-left"
              >
                <PhysicalBookVolume
                  coverUrl={item.cover_url}
                  title={item.title}
                  category={item.type_name}
                />
                <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-[#595279]">
                  {item.type_name} · Vol. {item.volume_number}
                </p>
                <h3 className="mt-1 line-clamp-1 font-editorial text-xl font-semibold text-[#303242] group-hover:underline">
                  {item.title}
                </h3>
                <p className="line-clamp-1 text-xs text-[#595279]">
                  {item.author}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmMode)}
        onClose={() => setConfirmMode(null)}
        onConfirm={handleConfirmTxAction}
        loading={actionBusy}
        variant={confirmMode === 'cancel' ? 'danger' : 'primary'}
        title={
          confirmMode === 'return'
            ? 'Confirm Book Return'
            : 'Withdraw Borrow Request'
        }
        message={
          confirmMode === 'return'
            ? `Record the return of "${book.title}"? This marks your transaction as returned and restores shelf stock.`
            : `Cancel your pending borrow request for "${book.title}"?`
        }
        confirmLabel={confirmMode === 'return' ? 'Confirm Return' : 'Cancel Request'}
      />
    </div>
  );
}
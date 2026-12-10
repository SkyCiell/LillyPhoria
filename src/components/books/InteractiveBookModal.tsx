import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getBookById } from '../../services/bookService';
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
import { getErrorMessage } from '../../lib/api';
import { borrowRequestSchema, type BorrowRequestValues } from '../../lib/schemas';
import type { Book, Transaction } from '../../types/database';
import { BookCover, LilyHairlineDivider } from '../ui/BookCover';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Logo } from '../ui/Logo';
import { QuantitySelector } from '../ui/QuantitySelector';
import { StatusBadge, StockStatusChip } from '../ui/StatusBadge';

export interface BookOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface SelectedBookPayload {
  book: Book;
  originRect: BookOriginRect;
  getSourceElement: () => HTMLElement | null;
}

interface InteractiveBookModalProps {
  selected: SelectedBookPayload | null;
  onRequestClose: () => void;
  onExitComplete: () => void;
  onBookUpdated?: () => void;
}

type FolioPage = 0 | 1 | 2;

interface PageTurnState {
  key: number;
  direction: 'next' | 'prev';
}

const BOOK_OPEN_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const BOOK_CLOSE_EASE: [number, number, number, number] = [0.32, 0.04, 0.24, 1];
const PAGE_TURN_EASE: [number, number, number, number] = [0.24, 0.9, 0.32, 1];
const FOLIO_LABELS = ['Overview', 'Synopsis', 'Edition'] as const;

export function InteractiveBookModal({
  selected,
  onRequestClose,
  onExitComplete,
  onBookUpdated,
}: InteractiveBookModalProps) {
  const { profile } = useAuth();
  const toast = useToast();

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const [liveBook, setLiveBook] = useState<Book | null>(selected?.book ?? null);
  const [activeTx, setActiveTx] = useState<Transaction | null>(null);
  const [loadingTx, setLoadingTx] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'return' | 'cancel' | null>(
    null
  );
  const [actionBusy, setActionBusy] = useState(false);

  const [pageIndex, setPageIndex] = useState<FolioPage>(0);
  const [pageTurn, setPageTurn] = useState<PageTurnState | null>(null);
  const turnCounterRef = useRef(0);

  const todayDate = toDateInputValue(new Date());
  const minDate = toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const maxDate = toDateInputValue(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  const {
    register,
    handleSubmit,
    reset,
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

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const refreshBookAndTx = useCallback(async () => {
    if (!selected || !profile) return;
    setLoadingTx(true);
    try {
      const [freshBook, freshTx] = await Promise.all([
        getBookById(selected.book.id),
        getUserActiveTransactionForBook(profile.id, selected.book.id),
      ]);
      setLiveBook(freshBook);
      setActiveTx(freshTx);
    } catch {
      // Keep initial card snapshot if refresh fails transiently
    } finally {
      setLoadingTx(false);
    }
  }, [selected, profile]);

  useEffect(() => {
    if (!selected) {
      setLiveBook(null);
      setActiveTx(null);
      setConfirmMode(null);
      setPageIndex(0);
      setPageTurn(null);
      return;
    }

    setLiveBook(selected.book);
    setPageIndex(0);
    setPageTurn(null);
    reset({
      borrowingDate: todayDate,
      dueDate: getDefaultDueDateInput(7),
      quantity: 1,
    });
    void refreshBookAndTx();
  }, [selected, reset, refreshBookAndTx, todayDate]);

  const goToPage = useCallback(
    (target: FolioPage) => {
      if (target === pageIndex) return;
      const direction: 'next' | 'prev' = target > pageIndex ? 'next' : 'prev';
      turnCounterRef.current += 1;
      setPageTurn({ key: turnCounterRef.current, direction });
      setPageIndex(target);
    },
    [pageIndex]
  );

  const handleRequestClose = useCallback(() => {
    setPageTurn(null);
    setConfirmMode(null);
    onRequestClose();
  }, [onRequestClose]);

  // Lock background scroll and bind Escape / Arrow page navigation while open
  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (confirmMode || actionBusy) return;
      if (event.key === 'Escape') {
        handleRequestClose();
      } else if (
        event.key === 'ArrowRight' &&
        !(event.target instanceof HTMLInputElement)
      ) {
        if (pageIndex < 2) goToPage((pageIndex + 1) as FolioPage);
      } else if (
        event.key === 'ArrowLeft' &&
        !(event.target instanceof HTMLInputElement)
      ) {
        if (pageIndex > 0) goToPage((pageIndex - 1) as FolioPage);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selected, confirmMode, actionBusy, handleRequestClose, pageIndex, goToPage]);

  const onSubmitBorrow = async (values: BorrowRequestValues) => {
    const targetBook = liveBook ?? selected?.book;
    if (!targetBook) return;
    try {
      await requestBorrow(targetBook.id, values.dueDate);
      toast.success(
        'Borrow request submitted',
        `Your request for "${targetBook.title}" awaits librarian approval.`
      );
      await refreshBookAndTx();
      onBookUpdated?.();
    } catch (err) {
      toast.error('Request rejected', getErrorMessage(err));
    }
  };

  const handleConfirmTxAction = async () => {
    const targetBook = liveBook ?? selected?.book;
    if (!activeTx || !confirmMode || !targetBook) return;
    setActionBusy(true);
    try {
      if (confirmMode === 'return') {
        await returnBook(activeTx.id);
        toast.success(
          'Book returned',
          `"${targetBook.title}" has been returned and shelf stock restored.`
        );
      } else {
        await cancelBorrowRequest(activeTx.id);
        toast.info(
          'Request cancelled',
          'Your pending borrow request has been withdrawn.'
        );
      }
      setConfirmMode(null);
      await refreshBookAndTx();
      onBookUpdated?.();
    } catch (err) {
      toast.error('Action failed', getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  const displayBook = liveBook ?? selected?.book ?? null;
  const effectiveTxStatus = activeTx ? getEffectiveStatus(activeTx) : null;

  // Responsive 3D book spread geometry
  const isWideSpread = viewport.width >= 768;
  const pageWidth = isWideSpread
    ? Math.min(430, Math.max(330, Math.floor((viewport.width - 72) / 2)))
    : Math.min(viewport.width - 28, 410);
  const pageHeight = isWideSpread
    ? Math.min(600, Math.max(460, viewport.height - 56))
    : Math.min(600, Math.max(460, viewport.height - 40));

  const closedCenterLeft = (viewport.width - pageWidth) / 2;
  const openRightPageLeft = isWideSpread
    ? viewport.width / 2
    : (viewport.width - pageWidth) / 2;
  const openTop = Math.max(20, (viewport.height - pageHeight) / 2);

  const liveReturnRect =
    selected?.getSourceElement()?.getBoundingClientRect() ?? selected?.originRect;

  const startRect = selected?.originRect;
  const endRect = liveReturnRect ?? selected?.originRect;
  const startX = startRect ? startRect.left - openRightPageLeft : 0;
  const startY = startRect ? startRect.top - openTop : 0;
  const startScaleX =
    startRect && startRect.width > 0 ? startRect.width / pageWidth : 0.65;
  const startScaleY =
    startRect && startRect.height > 0 ? startRect.height / pageHeight : 0.65;

  const returnX = endRect ? endRect.left - openRightPageLeft : startX;
  const returnY = endRect ? endRect.top - openTop : startY;
  const returnScaleX =
    endRect && endRect.width > 0 ? endRect.width / pageWidth : startScaleX;
  const returnScaleY =
    endRect && endRect.height > 0 ? endRect.height / pageHeight : startScaleY;
  const centerOffsetX = closedCenterLeft - openRightPageLeft;

  return (
    <MotionConfig reducedMotion="never">
      <AnimatePresence onExitComplete={onExitComplete}>
        {selected && displayBook ? (
          <motion.div
            key={`book-stage-${displayBook.id}`}
            role="dialog"
            aria-modal="true"
            aria-label={displayBook.title}
            className="fixed inset-0 z-50 overflow-hidden"
            style={{ perspective: '2000px' }}
          >
            {/* Scrim Backdrop */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 bg-[#282639]/72"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.34, ease: 'easeOut' } }}
              exit={{ opacity: 0, transition: { duration: 0.36, delay: 0.18, ease: 'easeIn' } }}
              onClick={() => {
                if (!confirmMode && !actionBusy) handleRequestClose();
              }}
            />

            {/* 3D Book Volume Container (100% GPU-composited transform flight; pointer-events-none so Z-0 right page receives all clicks cleanly) */}
            <motion.div
              className="pointer-events-none fixed"
              style={{
                left: openRightPageLeft,
                top: openTop,
                width: pageWidth,
                height: pageHeight,
                transformOrigin: 'top left',
                transformStyle: 'preserve-3d',
                willChange: 'transform',
              }}
              initial={{
                x: startX,
                y: startY,
                scaleX: startScaleX,
                scaleY: startScaleY,
              }}
              animate={
                isWideSpread
                  ? {
                      x: [startX, centerOffsetX * 0.55, 0],
                      y: [startY, startY * 0.22, 0],
                      scaleX: [startScaleX, 0.94, 1],
                      scaleY: [startScaleY, 0.94, 1],
                      transition: {
                        duration: 0.78,
                        times: [0, 0.32, 1],
                        ease: BOOK_OPEN_EASE,
                      },
                    }
                  : {
                      x: [startX, 0],
                      y: [startY, 0],
                      scaleX: [startScaleX, 1],
                      scaleY: [startScaleY, 1],
                      transition: {
                        duration: 0.66,
                        ease: BOOK_OPEN_EASE,
                      },
                    }
              }
              exit={
                isWideSpread
                  ? {
                      x: [0, centerOffsetX * 0.5, returnX],
                      y: [0, returnY * 0.25, returnY],
                      scaleX: [1, 0.92, returnScaleX],
                      scaleY: [1, 0.92, returnScaleY],
                      transition: {
                        duration: 0.68,
                        times: [0, 0.45, 1],
                        ease: BOOK_CLOSE_EASE,
                      },
                    }
                  : {
                      x: [0, returnX],
                      y: [0, returnY],
                      scaleX: [1, returnScaleX],
                      scaleY: [1, returnScaleY],
                      transition: {
                        duration: 0.56,
                        ease: BOOK_CLOSE_EASE,
                      },
                    }
              }
            >
              {/* RIGHT COVER + EXACT REMAINING SHEETS UNDERNEATH (2 - pageIndex sheets; total across book = 3) */}
              <motion.div
                className="pointer-events-none absolute -inset-y-0.5 -right-0.5 left-0 rounded-r-md rounded-l-xs border border-[#9884B7]/45 bg-[#282639] book-volume-shadow"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: [1, 1, 0],
                  transition: {
                    duration: 0.58,
                    times: [0, 0.58, 1],
                    ease: BOOK_CLOSE_EASE,
                  },
                }}
              />

              {Array.from({ length: 2 - pageIndex }).map((_, idx) => {
                const depthStep = idx + 1;
                return (
                  <motion.div
                    key={`right-under-${depthStep}`}
                    aria-hidden="true"
                    className="paper-folio pointer-events-none absolute inset-y-0 left-0 rounded-r-[3px] rounded-l-xs border-r border-[#9884B7]/45 shadow-[1px_1px_2px_rgba(24,14,38,0.14)]"
                    initial={{ x: 0, opacity: 1 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{
                      x: -(depthStep * 1.5),
                      opacity: 0,
                      transition: { duration: 0.24, ease: BOOK_CLOSE_EASE },
                    }}
                    style={{
                      right: -(depthStep * 1.5),
                      top: depthStep * 0.5,
                      bottom: depthStep * 0.5,
                      transform: `translateZ(-${depthStep * 0.6}px)`,
                      backgroundColor: depthStep === 1 ? '#F7EAF7' : '#E6C5E6',
                    }}
                  />
                );
              })}

              <motion.div
                className="paper-folio pointer-events-auto relative h-full w-full rounded-r-[3px] rounded-l-xs border-r border-[#9884B7]/45 shadow-[inset_0_1px_2px_rgba(36,22,54,0.08),inset_0_-1px_2px_rgba(36,22,54,0.08)]"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: [1, 1, 0],
                  transition: {
                    duration: 0.56,
                    times: [0, 0.52, 1],
                    ease: BOOK_CLOSE_EASE,
                  },
                }}
              >
                {/* Inner spine gutter shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#282639]/14 via-[#4A4566]/4 to-transparent"
                />

                {/* Cover opening cast shadow */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 rounded-r-md bg-gradient-to-r from-[#303242]/22 via-[#303242]/6 to-transparent"
                  initial={{ opacity: 0.85 }}
                  animate={{
                    opacity: [0.85, 0.28, 0],
                    transition: {
                      duration: 0.78,
                      times: [0, 0.45, 1],
                      ease: BOOK_OPEN_EASE,
                    },
                  }}
                  exit={{
                    opacity: [0, 0.38, 0.85],
                    transition: { duration: 0.48, ease: BOOK_CLOSE_EASE },
                  }}
                />

                {/* 3D Curved Page-Turn Leaf overlay when flipping between folios */}
                {pageTurn ? (
                  <motion.div
                    key={pageTurn.key}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30"
                    style={{
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      willChange: 'transform, opacity',
                    }}
                    initial={{
                      rotateY: pageTurn.direction === 'next' ? 0 : -180,
                      skewY: 0,
                      rotateZ: 0,
                      scaleX: 1,
                      opacity: 1,
                    }}
                    animate={{
                      rotateY:
                        pageTurn.direction === 'next'
                          ? [0, -88, -180]
                          : [-180, -92, 0],
                      skewY: [0, -3.4, 0],
                      rotateZ: [0, -1.4, 0],
                      scaleX: [1, 0.96, 1],
                      opacity: [1, 1, 0],
                      transition: {
                        duration: 0.58,
                        times: [0, 0.52, 1],
                        ease: PAGE_TURN_EASE,
                      },
                    }}
                    onAnimationComplete={() => {
                      const activeKey = pageTurn.key;
                      setPageTurn((prev) => (prev?.key === activeKey ? null : prev));
                    }}
                  >
                    <div
                      className="paper-folio absolute inset-0 overflow-hidden rounded-r-md rounded-l-xs border border-[#9884B7]/40 shadow-[-10px_4px_28px_-12px_rgba(30,18,46,0.38)]"
                      style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="h-full w-full bg-gradient-to-r from-[#303242]/12 via-[#FCF7FD]/40 to-[#303242]/8" />
                    </div>
                    <div
                      className="paper-folio absolute inset-0 overflow-hidden rounded-l-md rounded-r-xs border border-[#9884B7]/35 shadow-[10px_4px_26px_-12px_rgba(30,18,46,0.32)]"
                      style={{
                        transform: 'rotateY(180deg)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="h-full w-full bg-gradient-to-l from-[#303242]/16 via-transparent to-[#303242]/5" />
                    </div>
                  </motion.div>
                ) : null}

                {/* Right Page Interactive Content */}
                <motion.div
                  className="relative z-10 flex h-full flex-col pl-7 pr-6 py-5 sm:pl-9 sm:pr-8 sm:py-6"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    transition: { delay: 0.25, duration: 0.26 },
                  }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                >
                  {/* Top Bar: Folio Navigation Tabs + Close */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#9884B7]/25 pb-3">
                    <div
                      role="tablist"
                      aria-label="Book pages"
                      className="flex items-center gap-1"
                    >
                      {FOLIO_LABELS.map((label, idx) => {
                        const target = idx as FolioPage;
                        const active = pageIndex === target;
                        return (
                          <button
                            key={label}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => goToPage(target)}
                            className={`rounded-sm px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[#282639] text-[#FCF7FD]'
                                : 'text-[#595279] hover:bg-[#E6C5E6] hover:text-[#303242]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleRequestClose}
                      aria-label="Close book"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#9884B7]/40 bg-[#F7EAF7] text-[#4A4566] transition-colors hover:bg-[#E6C5E6]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Scrollable Active Folio Body */}
                  <div className="mt-4 flex-1 overflow-y-auto pr-1">
                    {pageIndex === 0 ? (
                      <div className="flex min-h-full flex-col justify-between space-y-4">
                        <div>
                          <p className="text-xs font-medium text-[#595279]">
                            {displayBook.type_name}
                            {displayBook.series_title
                              ? ` · ${displayBook.series_title} (Vol. ${displayBook.volume_number})`
                              : ` · Vol. ${displayBook.volume_number}`}
                          </p>
                          <h2 className="mt-1 font-editorial text-2xl font-semibold leading-tight text-[#303242] sm:text-3xl">
                            {displayBook.title}
                          </h2>
                          <p className="mt-0.5 text-sm font-medium text-[#595279]">
                            by {displayBook.author}
                          </p>

                          {displayBook.genres.length > 0 ? (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {displayBook.genres.map((genre) => (
                                <span
                                  key={genre}
                                  className="rounded-xs border border-[#9884B7]/40 bg-[#F7EAF7] px-2 py-0.5 text-[11px] font-medium text-[#4A4566]"
                                >
                                  {genre}
                                </span>
                              ))}
                            </div>
                          ) : null}

                          <LilyHairlineDivider className="my-4" />

                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-semibold text-[#595279]">
                                Synopsis
                              </h3>
                              <div className="flex items-center gap-3">
                                <Link
                                  to={`/books/${displayBook.id}/preview`}
                                  onClick={onRequestClose}
                                  className="text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                                >
                                  Read Preview
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => goToPage(1)}
                                  className="text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                                >
                                  Full reading page
                                </button>
                              </div>
                            </div>
                            <p className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-[#4A4566]">
                              {displayBook.synopsis ||
                                'No synopsis has been recorded for this volume.'}
                            </p>
                          </div>

                          {!isWideSpread ? (
                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#595279]">
                              <StockStatusChip
                                available={displayBook.available_stock}
                                stock={displayBook.stock}
                              />
                            </div>
                          ) : null}
                        </div>

                        {/* Inline Borrowing Desk */}
                        <div className="space-y-3 border border-[#9884B7]/40 bg-[#F7EAF7] p-4">
                          {loadingTx ? (
                            <p className="text-xs font-medium text-[#595279]">
                              Checking your loan status...
                            </p>
                          ) : activeTx && effectiveTxStatus ? (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <StatusBadge status={effectiveTxStatus} />
                                <span className="font-mono text-xs font-medium text-[#595279] tabular-nums">
                                  Due {formatDate(activeTx.due_date)}
                                </span>
                              </div>
                              {activeTx.status === 'pending' ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full rounded-sm"
                                  icon={<XCircle className="h-4 w-4" />}
                                  onClick={() => setConfirmMode('cancel')}
                                >
                                  Cancel Pending Request
                                </Button>
                              ) : (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="w-full rounded-sm"
                                  icon={<RotateCcw className="h-4 w-4" />}
                                  onClick={() => setConfirmMode('return')}
                                >
                                  Return Book Now
                                </Button>
                              )}
                            </div>
                          ) : displayBook.available_stock <= 0 ? (
                            <div>
                              <p className="text-xs font-semibold text-[#8F1D3A]">
                                Currently Out of Stock
                              </p>
                              <p className="mt-0.5 text-xs text-[#4A4566]">
                                All {displayBook.stock} copies are currently checked out.
                              </p>
                            </div>
                          ) : (
                            <form
                              onSubmit={(e) => {
                                void handleSubmit(onSubmitBorrow)(e);
                              }}
                              noValidate
                              className="space-y-3"
                            >
                              <div className="flex items-center gap-2">
                                <CalendarClock
                                  className="h-4 w-4 text-[#595279]"
                                  aria-hidden="true"
                                />
                                <span className="text-xs font-semibold text-[#303242]">
                                  Borrowing Window
                                </span>
                              </div>

                              {profile ? (
                                <p className="rounded-sm border border-[#9884B7]/30 bg-[#FCF7FD] px-2.5 py-1.5 text-[11px] text-[#4A4566]">
                                  Borrower:{' '}
                                  <span className="font-semibold text-[#303242]">
                                    {profile.full_name}
                                  </span>{' '}
                                  ({profile.email})
                                </p>
                              ) : null}

                              <div className="grid gap-2.5 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor="modal-borrow-date"
                                    className="block text-[11px] font-semibold text-[#303242]"
                                  >
                                    Borrowing Date
                                  </label>
                                  <input
                                    id="modal-borrow-date"
                                    type="date"
                                    min={todayDate}
                                    max={todayDate}
                                    className="mt-1 min-h-10 w-full rounded-sm border border-[#9884B7]/55 bg-[#FCF7FD] px-2.5 py-1.5 text-xs text-[#303242]"
                                    {...register('borrowingDate')}
                                  />
                                  {errors.borrowingDate ? (
                                    <p className="mt-1 text-[11px] font-medium text-[#8F1D3A]">
                                      {errors.borrowingDate.message}
                                    </p>
                                  ) : null}
                                </div>
                                <div>
                                  <label
                                    htmlFor="modal-due-date"
                                    className="block text-[11px] font-semibold text-[#303242]"
                                  >
                                    Return Due Date
                                  </label>
                                  <input
                                    id="modal-due-date"
                                    type="date"
                                    min={dynamicDueBounds.min}
                                    max={dynamicDueBounds.max}
                                    className="mt-1 min-h-10 w-full rounded-sm border border-[#9884B7]/55 bg-[#FCF7FD] px-2.5 py-1.5 text-xs text-[#303242]"
                                    {...register('dueDate')}
                                  />
                                  {errors.dueDate ? (
                                    <p className="mt-1 text-[11px] font-medium text-[#8F1D3A]">
                                      {errors.dueDate.message}
                                    </p>
                                  ) : null}
                                </div>
                              </div>

                              <QuantitySelector
                                id="modal-borrow-quantity"
                                label="Quantity"
                                value={Number(watchedQuantity) || 1}
                                min={1}
                                max={Math.min(1, displayBook.available_stock)}
                                helperText={`Max 1 copy (${displayBook.available_stock} in stock)`}
                                error={errors.quantity?.message}
                                onChange={(nextQty) =>
                                  setValue('quantity', nextQty, {
                                    shouldValidate: true,
                                  })
                                }
                              />

                              <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                loading={isSubmitting}
                                icon={<BookOpen className="h-4 w-4" />}
                                className="w-full rounded-sm"
                              >
                                Request to Borrow
                              </Button>
                            </form>
                          )}
                        </div>
                      </div>
                    ) : pageIndex === 1 ? (
                      <div className="space-y-4">
                        <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
                          {displayBook.title}
                        </h2>
                        <LilyHairlineDivider />
                        <p className="text-[15px] leading-7 text-[#303242] first-letter:float-left first-letter:mr-2.5 first-letter:font-editorial first-letter:text-5xl first-letter:leading-none first-letter:font-semibold first-letter:text-[#595279]">
                          {displayBook.synopsis ||
                            'No synopsis has been recorded for this volume in the school archive.'}
                        </p>
                        {displayBook.series_title ? (
                          <div className="border-l-2 border-[#9884B7] bg-[#F7EAF7] px-4 py-3">
                            <p className="text-xs font-semibold text-[#595279]">
                              Series
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#4A4566]">
                              Part of the <span className="font-semibold">{displayBook.series_title}</span> collection (Volume {displayBook.volume_number}).
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
                          Edition Details
                        </h2>
                        <LilyHairlineDivider />
                        <dl className="divide-y divide-[#9065BB]/25 border-y border-[#9884B7]/25 text-xs">
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Title</dt>
                            <dd className="text-right font-semibold text-[#303242]">
                              {displayBook.title}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Format</dt>
                            <dd className="text-right font-medium text-[#303242]">
                              {displayBook.type_name}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Author</dt>
                            <dd className="text-right font-medium text-[#303242]">
                              {displayBook.author}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Illustrator</dt>
                            <dd className="text-right font-medium text-[#303242]">
                              {displayBook.illustrator || 'None listed'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Publisher</dt>
                            <dd className="text-right font-medium text-[#303242]">
                              {displayBook.publisher || 'Not listed'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Release Year</dt>
                            <dd className="text-right font-mono font-medium text-[#303242] tabular-nums">
                              {displayBook.release_year || 'Unknown'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">ISBN</dt>
                            <dd className="text-right font-mono font-medium text-[#303242]">
                              {displayBook.isbn || 'N/A'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-[#595279]">Shelf Stock</dt>
                            <dd className="text-right font-mono font-semibold text-[#303242] tabular-nums">
                              {displayBook.available_stock} / {displayBook.stock}
                            </dd>
                          </div>
                        </dl>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <Link
                            to={`/books/${displayBook.id}/preview`}
                            onClick={onRequestClose}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Read Preview</span>
                          </Link>
                          <Link
                            to={`/student/books/${displayBook.id}`}
                            onClick={onRequestClose}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] underline decoration-[#9884B7] underline-offset-4 hover:text-[#303242]"
                          >
                            <span>Open full catalog page</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Page Turn Footer Controls */}
                  <div className="mt-4 flex items-center justify-between border-t border-[#9884B7]/25 pt-3">
                    <button
                      type="button"
                      disabled={pageIndex === 0}
                      onClick={() => goToPage((pageIndex - 1) as FolioPage)}
                      className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-semibold text-[#4A4566] transition-colors hover:bg-[#E6C5E6] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>

                    <span className="text-xs font-medium text-[#595279] tabular-nums">
                      Page {pageIndex + 1} of 3
                    </span>

                    <button
                      type="button"
                      disabled={pageIndex === 2}
                      onClick={() => goToPage((pageIndex + 1) as FolioPage)}
                      className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-semibold text-[#4A4566] transition-colors hover:bg-[#E6C5E6] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              </motion.div>

              {/* 3D ROTATING FRONT COVER (pointer-events-none ALWAYS so it never intercepts buttons) */}
              <motion.div
                className="pointer-events-none absolute inset-0"
                style={{
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  willChange: 'transform, opacity',
                }}
                initial={{ rotateY: 0, skewY: 0, opacity: 1 }}
                animate={
                  isWideSpread
                    ? {
                        rotateY: [0, -18, -180],
                        skewY: [0, -1.8, 0],
                        opacity: 1,
                        transition: {
                          duration: 0.8,
                          times: [0, 0.28, 1],
                          ease: BOOK_OPEN_EASE,
                        },
                      }
                    : {
                        rotateY: [0, -24, -165],
                        skewY: [0, -1.6, 0],
                        opacity: [1, 1, 0],
                        transition: {
                          duration: 0.66,
                          times: [0, 0.42, 1],
                          ease: BOOK_OPEN_EASE,
                        },
                      }
                }
                exit={
                  isWideSpread
                    ? {
                        rotateY: [-180, -22, 0],
                        skewY: [0, -1.5, 0],
                        opacity: 1,
                        transition: {
                          duration: 0.68,
                          times: [0, 0.48, 1],
                          ease: BOOK_CLOSE_EASE,
                        },
                      }
                    : {
                        rotateY: [-165, -24, 0],
                        skewY: [0, -1.4, 0],
                        opacity: [0, 1, 1],
                        transition: {
                          duration: 0.56,
                          times: [0, 0.48, 1],
                          ease: BOOK_CLOSE_EASE,
                        },
                      }
                }
              >
                {/* OUTER FRONT COVER FACE (offset +6px on Z so it sits cleanly in front of all inner pages at 0deg) */}
                <div
                  className="absolute inset-0 overflow-hidden rounded-r-md rounded-l-xs border border-[#9884B7]/55 bg-[#282639] shadow-[0_20px_42px_-12px_rgba(24,14,38,0.65)]"
                  style={{
                    transform: 'translateZ(6px)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                >
                  <BookCover
                    coverUrl={displayBook.cover_url}
                    title={displayBook.title}
                    category={displayBook.type_name}
                    className="h-full w-full"
                  />
                  <div
                    aria-hidden="true"
                    className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-5"
                  />
                </div>

                {/* INNER LEFT COVER BOARD + TURNED SHEETS (0, 1, or 2 sheets matching pageIndex; total across book = 3) */}
                {isWideSpread ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-l-md rounded-r-xs border border-[#9884B7]/50 bg-[#282639] shadow-[inset_-14px_0_24px_-16px_rgba(12,8,20,0.68),0_22px_42px_-14px_rgba(24,14,38,0.52)]"
                    style={{
                      transform: 'rotateY(180deg) translateZ(1px)',
                      transformStyle: 'preserve-3d',
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                  >
                    {Array.from({ length: pageIndex }).map((_, idx) => {
                      const step = idx + 1;
                      return (
                        <motion.div
                          key={`left-turned-${step}`}
                          className="paper-folio absolute inset-y-0.5 right-0 rounded-l-[3px] rounded-r-xs border-l border-[#9884B7]/50 shadow-[-1px_1px_2px_rgba(24,14,38,0.18)]"
                          initial={{ x: 0, opacity: 1 }}
                          animate={{ x: 0, opacity: 1 }}
                          exit={{
                            x: step * 1.5,
                            opacity: 0,
                            transition: { duration: 0.24, ease: BOOK_CLOSE_EASE },
                          }}
                          style={{
                            left: -(step * 1.5),
                            top: step * 0.5,
                            bottom: step * 0.5,
                            transform: `translateZ(${1 + step * 0.6}px)`,
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            backgroundColor: step === 1 ? '#F7EAF7' : '#FCF7FD',
                          }}
                        />
                      );
                    })}
                  </div>
                ) : null}

                {/* INNER LEFT ENDPAPER (Ex Libris folio bound onto the left side) */}
                <div
                  className="dark-panel absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-md rounded-r-xs border border-[#9884B7]/50 bg-[#282639] p-6 text-[#FCF7FD] shadow-[inset_-18px_0_28px_-16px_rgba(12,8,20,0.65)]"
                  style={{
                    transform: 'rotateY(180deg) translateZ(4px)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-[#9884B7]/35 pb-4">
                      <div className="flex items-center gap-2.5">
                        <Logo variant="icon" size="sm" alt="" />
                        <span className="font-editorial text-lg font-semibold text-[#FCF7FD]">
                          LillyPhoria Ex Libris
                        </span>
                      </div>
                      {displayBook.age_rating ? (
                        <span className="rounded-xs border border-[#9884B7]/45 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#E6C5E6]">
                          {displayBook.age_rating}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-6 flex justify-center">
                      <div className="relative aspect-[2/3] w-40 overflow-hidden rounded-r-sm rounded-l-xs border border-[#9884B7]/40 shadow-[0_14px_28px_-12px_rgba(12,8,20,0.8)]">
                        <BookCover
                          coverUrl={displayBook.cover_url}
                          title={displayBook.title}
                          category={displayBook.type_name}
                          className="h-full w-full"
                        />
                        <div
                          aria-hidden="true"
                          className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3"
                        />
                      </div>
                    </div>

                    <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-[#9884B7]/25 pt-4 text-xs">
                      <div>
                        <dt className="text-xs text-[#D8AFDC]">Format</dt>
                        <dd className="mt-0.5 font-medium text-[#FCF7FD]">
                          {displayBook.type_name}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#D8AFDC]">Volume</dt>
                        <dd className="mt-0.5 font-mono font-medium text-[#FCF7FD] tabular-nums">
                          {displayBook.volume_number}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#D8AFDC]">Publisher</dt>
                        <dd className="mt-0.5 truncate font-medium text-[#FCF7FD]">
                          {displayBook.publisher || 'Not listed'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#D8AFDC]">Year</dt>
                        <dd className="mt-0.5 font-mono font-medium text-[#FCF7FD] tabular-nums">
                          {displayBook.release_year || 'Unknown'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#9884B7]/35 pt-4">
                    <StockStatusChip
                      available={displayBook.available_stock}
                      stock={displayBook.stock}
                    />
                    {displayBook.isbn ? (
                      <span className="font-mono text-[11px] text-[#D8AFDC]">
                        {displayBook.isbn}
                      </span>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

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
            ? `Record the return of "${displayBook?.title ?? 'this book'}"? Its available shelf stock will be restored.`
            : `Cancel your pending borrow request for "${displayBook?.title ?? 'this book'}"?`
        }
        confirmLabel={
          confirmMode === 'return' ? 'Confirm Return' : 'Cancel Request'
        }
      />
    </MotionConfig>
  );
}

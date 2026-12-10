import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlignJustify,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Minus,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getBookPreview } from '../../services/bookService';
import { getPreviewForBook } from '../../data/bookPreviews';
import { getErrorMessage } from '../../lib/api';
import type { Book } from '../../types/database';
import { BookCover } from '../../components/ui/BookCover';
import { Button } from '../../components/ui/Button';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

type ReaderTheme = 'light' | 'dark';
type FontScale = 'sm' | 'md' | 'lg';
type LineSpacing = 'snug' | 'balanced' | 'relaxed';

const FONT_SIZE_CLASSES: Record<FontScale, string> = {
  sm: 'text-[16px]',
  md: 'text-[18px]',
  lg: 'text-[20px]',
};

const LINE_HEIGHT_CLASSES: Record<LineSpacing, string> = {
  snug: 'leading-[1.62]',
  balanced: 'leading-[1.82]',
  relaxed: 'leading-[2.02]',
};

const FONT_SCALE_ORDER: FontScale[] = ['sm', 'md', 'lg'];
const FONT_SCALE_LABELS: Record<FontScale, string> = {
  sm: 'Compact',
  md: 'Standard',
  lg: 'Large',
};

const LINE_SPACING_ORDER: LineSpacing[] = ['snug', 'balanced', 'relaxed'];
const LINE_SPACING_LABELS: Record<LineSpacing, string> = {
  snug: 'Snug',
  balanced: 'Balanced',
  relaxed: 'Relaxed',
};

interface SavedPreviewPrefs {
  pageIndex?: number;
  theme?: ReaderTheme;
  fontScale?: FontScale;
  lineSpacing?: LineSpacing;
}

function readSavedPrefs(bookId: string | undefined): SavedPreviewPrefs {
  if (!bookId) return {};
  try {
    const raw = window.localStorage.getItem(`lillyphoria_preview_${bookId}`);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPreviewPrefs;
  } catch {
    return {};
  }
}

export function BookPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, role } = useAuth();

  const initialPrefs = readSavedPrefs(id);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pageIndex, setPageIndex] = useState(
    typeof initialPrefs.pageIndex === 'number' && initialPrefs.pageIndex >= 0
      ? initialPrefs.pageIndex
      : 0
  );
  const [theme, setTheme] = useState<ReaderTheme>(
    initialPrefs.theme === 'dark' ? 'dark' : 'light'
  );
  const [fontScale, setFontScale] = useState<FontScale>(
    initialPrefs.fontScale && FONT_SCALE_ORDER.includes(initialPrefs.fontScale)
      ? initialPrefs.fontScale
      : 'md'
  );
  const [lineSpacing, setLineSpacing] = useState<LineSpacing>(
    initialPrefs.lineSpacing &&
      LINE_SPACING_ORDER.includes(initialPrefs.lineSpacing)
      ? initialPrefs.lineSpacing
      : 'balanced'
  );

  const loadPreview = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getBookPreview(id);
      setBook(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load book preview.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const preview = book ? getPreviewForBook(book) : null;
  const totalPages = preview ? preview.pages.length : 1;
  const safePageIndex = Math.min(pageIndex, Math.max(0, totalPages - 1));
  const progressPercent = Math.round(((safePageIndex + 1) / totalPages) * 100);

  // Persist reading position & typography preferences per book
  useEffect(() => {
    if (!id || !book) return;
    try {
      window.localStorage.setItem(
        `lillyphoria_preview_${id}`,
        JSON.stringify({
          pageIndex: safePageIndex,
          theme,
          fontScale,
          lineSpacing,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [id, book, safePageIndex, theme, fontScale, lineSpacing]);

  useEffect(() => {
    if (!preview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && safePageIndex < totalPages - 1) {
        setPageIndex((p) => Math.min(totalPages - 1, p + 1));
      } else if (e.key === 'ArrowLeft' && safePageIndex > 0) {
        setPageIndex((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [preview, safePageIndex, totalPages]);

  const stepFont = (delta: -1 | 1) => {
    const idx = FONT_SCALE_ORDER.indexOf(fontScale);
    const nextIdx = Math.min(
      FONT_SCALE_ORDER.length - 1,
      Math.max(0, idx + delta)
    );
    const nextScale = FONT_SCALE_ORDER[nextIdx];
    if (nextScale) setFontScale(nextScale);
  };

  const cycleLineSpacing = () => {
    const idx = LINE_SPACING_ORDER.indexOf(lineSpacing);
    const next = LINE_SPACING_ORDER[(idx + 1) % LINE_SPACING_ORDER.length];
    if (next) setLineSpacing(next);
  };

  const handleBack = () => {
    if (role === 'student' && book) {
      navigate(`/student/books/${book.id}`);
    } else if (role === 'admin') {
      navigate('/admin/books');
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/login');
    }
  };

  const handleBorrowClick = () => {
    if (!book) return;
    if (profile && role === 'student') {
      navigate(`/student/books/${book.id}`);
    } else {
      navigate('/login');
    }
  };

  const isDark = theme === 'dark';

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#F7EAF7] p-6 sm:p-10">
        <div className="mx-auto max-w-3xl">
          <LoadingState label="Opening preview reader..." />
        </div>
      </div>
    );
  }

  if (error || !book || !preview) {
    return (
      <div className="min-h-dvh bg-[#F7EAF7] p-6 sm:p-10">
        <div className="mx-auto max-w-3xl space-y-4">
          <Button
            variant="outline"
            size="sm"
            icon={<ArrowLeft className="h-4 w-4" />}
            onClick={handleBack}
          >
            Back
          </Button>
          <ErrorState
            title="Preview unavailable"
            message={error ?? 'Book record could not be found.'}
            onRetry={() => {
              void loadPreview();
            }}
          />
        </div>
      </div>
    );
  }

  const currentParagraphs = preview.pages[safePageIndex] ?? [];
  const isLastPage = safePageIndex === totalPages - 1;

  return (
    <div
      className={`min-h-dvh transition-colors duration-200 ${
        isDark
          ? 'dark-panel bg-[#282639] text-[#FCF7FD]'
          : 'bg-[#FCF7FD] text-[#303242]'
      }`}
    >
      {/* Minimalist Reader Toolbar */}
      <header
        className={`sticky top-0 z-30 border-b transition-colors duration-200 ${
          isDark
            ? 'border-[#9884B7]/25 bg-[#282639]/95'
            : 'border-[#9884B7]/25 bg-[#FCF7FD]/95'
        }`}
      >
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isDark
                  ? 'text-[#D8AFDC] hover:bg-[#393650]'
                  : 'text-[#303242] hover:bg-[#EFE1F4]'
              }`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="hidden min-w-0 md:block">
              <p className="truncate font-editorial text-lg font-semibold leading-none">
                {book.title}
              </p>
              <p
                className={`mt-1 truncate text-xs ${
                  isDark ? 'text-[#B7A5D3]' : 'text-[#595279]'
                }`}
              >
                {book.author}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono text-xs font-medium tabular-nums ${
                isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
              }`}
              aria-label="Reading progress"
            >
              {safePageIndex + 1}/{totalPages} ({progressPercent}%)
            </span>

            {/* Font size controls */}
            <div
              role="group"
              aria-label="Font size controls"
              className={`flex items-center rounded-sm border ${
                isDark ? 'border-[#9884B7]/40' : 'border-[#9884B7]/40'
              }`}
            >
              <button
                type="button"
                onClick={() => stepFont(-1)}
                disabled={fontScale === 'sm'}
                aria-label="Decrease font size"
                className={`flex h-9 w-9 items-center justify-center text-xs transition-colors disabled:opacity-35 ${
                  isDark ? 'hover:bg-[#393650]' : 'hover:bg-[#EFE1F4]'
                }`}
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span
                className={`px-2 font-mono text-[11px] font-medium ${
                  isDark ? 'text-[#E6C5E6]' : 'text-[#303242]'
                }`}
              >
                {FONT_SCALE_LABELS[fontScale]}
              </span>
              <button
                type="button"
                onClick={() => stepFont(1)}
                disabled={fontScale === 'lg'}
                aria-label="Increase font size"
                className={`flex h-9 w-9 items-center justify-center text-xs transition-colors disabled:opacity-35 ${
                  isDark ? 'hover:bg-[#393650]' : 'hover:bg-[#EFE1F4]'
                }`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Line spacing toggle */}
            <button
              type="button"
              onClick={cycleLineSpacing}
              aria-label={`Line spacing: ${LINE_SPACING_LABELS[lineSpacing]}`}
              className={`flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors ${
                isDark
                  ? 'border-[#9884B7]/40 bg-[#303242] text-[#E6C5E6] hover:bg-[#4A4566]'
                  : 'border-[#9884B7]/40 bg-[#F7EAF7] text-[#303242] hover:bg-[#EFE1F4]'
              }`}
            >
              <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline font-mono text-[11px]">
                {LINE_SPACING_LABELS[lineSpacing]}
              </span>
            </button>

            {/* Light / Dark theme toggle */}
            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              aria-label={
                isDark ? 'Switch to light reading theme' : 'Switch to dark reading theme'
              }
              className={`flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-semibold transition-colors ${
                isDark
                  ? 'border-[#9884B7]/45 bg-[#303242] text-[#FCF7FD] hover:bg-[#4A4566]'
                  : 'border-[#9884B7]/40 bg-[#F7EAF7] text-[#303242] hover:bg-[#EFE1F4]'
              }`}
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#D8AFDC]" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#595279]" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Thin reading progress bar */}
        <div
          className={`h-0.5 w-full ${
            isDark ? 'bg-[#393650]' : 'bg-[#E6C5E6]'
          }`}
        >
          <div
            className={`h-full transition-all duration-300 ${
              isDark ? 'bg-[#9884B7]' : 'bg-[#303242]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Editorial Reading Column */}
      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Book Masthead & Original Introductory Note */}
        <section
          className={`flex flex-col gap-6 border-b pb-8 sm:flex-row sm:items-start ${
            isDark ? 'border-[#9884B7]/25' : 'border-[#9884B7]/25'
          }`}
        >
          <div className="w-28 shrink-0 sm:w-32">
            <div className="aspect-[2/3] overflow-hidden rounded-r-sm rounded-l-xs border border-[#9884B7]/45 shadow-md">
              <BookCover
                coverUrl={book.cover_url}
                title={book.title}
                category={book.type_name}
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={`text-xs font-medium ${
                isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
              }`}
            >
              {book.type_name} · Preview Edition
            </p>
            <h1 className="mt-1.5 font-editorial text-3xl font-semibold leading-tight sm:text-4xl">
              {book.title}
            </h1>
            <p
              className={`mt-1 text-sm font-medium ${
                isDark ? 'text-[#E6C5E6]' : 'text-[#4A4566]'
              }`}
            >
              by {book.author}
              {book.publisher ? ` · ${book.publisher}` : ''}
              {book.release_year ? ` (${book.release_year})` : ''}
            </p>
            <p
              className={`mt-4 text-sm leading-relaxed ${
                isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
              }`}
            >
              {preview.introNote}
            </p>
          </div>
        </section>

        {/* Chapter Reading Surface */}
        <article
          key={safePageIndex}
          className="animate-panel-enter mt-10 space-y-6"
          aria-label={`Preview page ${safePageIndex + 1} of ${totalPages}`}
        >
          <header className="space-y-1">
            <p
              className={`text-xs font-medium ${
                isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
              }`}
            >
              Page {safePageIndex + 1} of {totalPages}
            </p>
            <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">
              {preview.chapterTitle}
            </h2>
          </header>

          <div
            className={`space-y-5 font-editorial ${FONT_SIZE_CLASSES[fontScale]} ${LINE_HEIGHT_CLASSES[lineSpacing]}`}
          >
            {currentParagraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={
                  safePageIndex === 0 && idx === 0
                    ? `first-letter:float-left first-letter:mr-2.5 first-letter:font-editorial first-letter:text-5xl first-letter:leading-none first-letter:font-semibold ${
                        isDark
                          ? 'first-letter:text-[#D8AFDC]'
                          : 'first-letter:text-[#595279]'
                      }`
                    : undefined
                }
              >
                {paragraph}
              </p>
            ))}
          </div>
        </article>

        {/* Page Navigation Controls */}
        <nav
          aria-label="Preview page navigation"
          className={`mt-12 flex items-center justify-between border-t pt-6 ${
            isDark ? 'border-[#9884B7]/25' : 'border-[#9884B7]/25'
          }`}
        >
          <button
            type="button"
            disabled={safePageIndex === 0}
            onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
              isDark
                ? 'text-[#E6C5E6] hover:bg-[#393650]'
                : 'text-[#303242] hover:bg-[#EFE1F4]'
            }`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous Page</span>
          </button>

          <span
            className={`font-mono text-xs font-medium tabular-nums ${
              isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
            }`}
          >
            Page {safePageIndex + 1} of {totalPages}
          </span>

          <button
            type="button"
            disabled={isLastPage}
            onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
              isDark
                ? 'text-[#E6C5E6] hover:bg-[#393650]'
                : 'text-[#303242] hover:bg-[#EFE1F4]'
            }`}
          >
            <span>Next Page</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>

        {/* End-of-Preview Borrow Action */}
        <section
          aria-label="Borrow this book"
          className={`mt-10 rounded-sm border p-6 ${
            isDark
              ? 'border-[#9884B7]/40 bg-[#303242]'
              : 'border-[#9884B7]/35 bg-[#F7EAF7]'
          } ${isLastPage ? 'ring-1 ring-[#9884B7]/50' : ''}`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p
                className={`text-xs font-medium ${
                  isDark ? 'text-[#D8AFDC]' : 'text-[#595279]'
                }`}
              >
                {book.available_stock > 0
                  ? `${book.available_stock} of ${book.stock} copies available`
                  : `Currently out of stock (${book.stock} total)`}
              </p>
              <h3 className="mt-1 font-editorial text-2xl font-semibold">
                {isLastPage
                  ? 'Ready to read the complete volume?'
                  : 'Enjoying the preview?'}
              </h3>
              <p
                className={`mt-1 text-sm ${
                  isDark ? 'text-[#D8AFDC]' : 'text-[#4A4566]'
                }`}
              >
                {profile && role === 'student'
                  ? 'Continue to the circulation desk to choose a return date and submit your borrow request.'
                  : 'Sign in with your student library account to request a physical copy.'}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant={isDark ? 'secondary' : 'primary'}
                icon={<BookOpen className="h-4 w-4" />}
                onClick={handleBorrowClick}
              >
                Borrow This Book
              </Button>
              {!profile ? (
                <Link
                  to="/register"
                  className={`inline-flex min-h-11 items-center rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                    isDark
                      ? 'border-[#9884B7]/45 text-[#E6C5E6] hover:bg-[#4A4566]'
                      : 'border-[#9884B7]/50 text-[#303242] hover:bg-[#EFE1F4]'
                  }`}
                >
                  Register
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

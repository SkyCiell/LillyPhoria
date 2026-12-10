import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Minus,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getBookPreview } from '../../services/bookService';
import {
  getNovelChapter,
  listNovelChapters,
  saveReadingProgress,
} from '../../services/chapterService';
import { getErrorMessage } from '../../lib/api';
import type { Book, Chapter, ChapterNavigation } from '../../types/database';
import { Button } from '../../components/ui/Button';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

type ReaderTheme = 'light' | 'dark';
type FontScale = 'sm' | 'md' | 'lg';

const FONT_SIZE_CLASSES: Record<FontScale, string> = {
  sm: 'text-[16px] leading-[1.75]',
  md: 'text-[18px] leading-[1.85]',
  lg: 'text-[20px] leading-[1.95]',
};

const FONT_SCALE_ORDER: FontScale[] = ['sm', 'md', 'lg'];

export function ChapterReaderPage() {
  const { id, chapterNumber } = useParams<{
    id: string;
    chapterNumber: string;
  }>();
  const navigate = useNavigate();
  const { profile, role } = useAuth();

  const novelId = Number(id);
  const currentChapterNumber = Number(chapterNumber);

  const [book, setBook] = useState<Book | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [navigation, setNavigation] = useState<ChapterNavigation | null>(null);
  const [allChapters, setAllChapters] = useState<Chapter[]>([]);
  const [showTocDrawer, setShowTocDrawer] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [fontScale, setFontScale] = useState<FontScale>('md');

  const loadChapterData = useCallback(async () => {
    if (!Number.isInteger(novelId) || novelId <= 0) {
      setError('Invalid novel ID.');
      setLoading(false);
      return;
    }
    if (!Number.isInteger(currentChapterNumber) || currentChapterNumber <= 0) {
      setError('Invalid chapter number.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [bookData, chapterRes, listRes] = await Promise.all([
        getBookPreview(novelId),
        getNovelChapter(novelId, currentChapterNumber),
        listNovelChapters(novelId),
      ]);

      setBook(bookData);
      setChapter(chapterRes.data);
      setNavigation(chapterRes.navigation);
      setAllChapters(listRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [novelId, currentChapterNumber]);

  useEffect(() => {
    void loadChapterData();
  }, [loadChapterData]);

  // Persist reading progress whenever an authenticated user opens a chapter
  useEffect(() => {
    if (!profile || !chapter || !Number.isInteger(novelId)) return;
    let cancelled = false;

    const persist = async () => {
      try {
        if (!cancelled) {
          await saveReadingProgress(novelId, {
            chapter_id: chapter.id,
            last_read_position: 100,
          });
        }
      } catch {
        // Non-blocking progress save
      }
    };

    void persist();
    return () => {
      cancelled = true;
    };
  }, [profile, chapter, novelId]);

  const backHref =
    role === 'admin'
      ? `/admin/books/${novelId}/chapters`
      : profile
        ? `/student/books/${novelId}`
        : `/books/${novelId}/preview`;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7EAF7] px-6 py-16">
        <LoadingState label="Opening chapter pages..." />
      </div>
    );
  }

  if (error || !book || !chapter || !navigation) {
    return (
      <div className="min-h-screen bg-[#F7EAF7] px-6 py-16">
        <div className="mx-auto max-w-2xl">
          <ErrorState
            message={error ?? 'Unable to load this chapter.'}
            onRetry={() => void loadChapterData()}
          />
          <div className="mt-4 text-center">
            <Link
              to={backHref}
              className="text-sm font-medium text-[#595279] underline hover:text-[#303242]"
            >
              Return to Novel
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDark = theme === 'dark';
  const paragraphs = chapter.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const goToChapter = (num: number | null) => {
    if (!num) return;
    setShowTocDrawer(false);
    navigate(`/books/${novelId}/chapters/${num}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={
        isDark
          ? 'min-h-screen bg-[#282639] text-[#FCF7FD] transition-colors duration-300'
          : 'min-h-screen bg-[#F7EAF7] text-[#303242] transition-colors duration-300'
      }
    >
      {/* Top Reader Bar */}
      <header
        className={
          isDark
            ? 'sticky top-0 z-30 border-b border-[#595279]/50 bg-[#282639]/95 backdrop-blur-sm'
            : 'sticky top-0 z-30 border-b border-[#B7A5D3]/45 bg-[#FCF7FD]/95 backdrop-blur-sm'
        }
      >
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to={backHref}
              className={
                isDark
                  ? 'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#E6C5E6] hover:bg-[#4A4566]'
                  : 'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#595279] hover:bg-[#F7EAF7]'
              }
            >
              <ArrowLeft className="h-4 w-4" />
              Novel
            </Link>
            <div className="hidden sm:block">
              <p className="font-display text-sm font-semibold leading-tight">
                {book.title}
              </p>
              <p
                className={
                  isDark ? 'text-xs text-[#D8AFDC]' : 'text-xs text-[#69699A]'
                }
              >
                Chapter {navigation.position} of {navigation.total}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTocDrawer((prev) => !prev)}
              aria-label="Toggle chapter list"
              className={
                isDark
                  ? 'inline-flex items-center gap-1.5 rounded-lg border border-[#595279] px-3 py-1.5 text-xs font-medium text-[#FCF7FD] hover:bg-[#4A4566]'
                  : 'inline-flex items-center gap-1.5 rounded-lg border border-[#B7A5D3]/60 px-3 py-1.5 text-xs font-medium text-[#4A4566] hover:bg-[#F7EAF7]'
              }
            >
              <List className="h-3.5 w-3.5" />
              Chapters
            </button>

            <div className="flex items-center rounded-lg border border-[#B7A5D3]/40 p-0.5">
              <button
                type="button"
                onClick={() => {
                  const idx = FONT_SCALE_ORDER.indexOf(fontScale);
                  const prevScale = FONT_SCALE_ORDER[idx - 1];
                  if (prevScale) setFontScale(prevScale);
                }}
                disabled={fontScale === 'sm'}
                aria-label="Decrease font size"
                className="rounded p-1.5 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-xs font-medium uppercase">
                {fontScale}
              </span>
              <button
                type="button"
                onClick={() => {
                  const idx = FONT_SCALE_ORDER.indexOf(fontScale);
                  const nextScale = FONT_SCALE_ORDER[idx + 1];
                  if (nextScale) {
                    setFontScale(nextScale);
                  }
                }}
                disabled={fontScale === 'lg'}
                aria-label="Increase font size"
                className="rounded p-1.5 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              aria-label="Toggle reading theme"
              className={
                isDark
                  ? 'rounded-lg border border-[#595279] p-2 text-[#E6C5E6] hover:bg-[#4A4566]'
                  : 'rounded-lg border border-[#B7A5D3]/60 p-2 text-[#595279] hover:bg-[#F7EAF7]'
              }
            >
              {isDark ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Chapter List Drawer */}
        {showTocDrawer ? (
          <div
            className={
              isDark
                ? 'border-t border-[#595279]/50 bg-[#303242] px-4 py-4'
                : 'border-t border-[#B7A5D3]/40 bg-[#FCF7FD] px-4 py-4'
            }
          >
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {allChapters.map((ch) => {
                const active = ch.chapter_number === chapter.chapter_number;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => goToChapter(ch.chapter_number)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-[#9884B7] bg-[#595279] font-semibold text-[#FCF7FD]'
                        : isDark
                          ? 'border-[#595279]/60 text-[#E6C5E6] hover:bg-[#4A4566]'
                          : 'border-[#B7A5D3]/40 text-[#303242] hover:bg-[#F7EAF7]'
                    }`}
                  >
                    <span className="mr-1.5 opacity-75">
                      Ch. {ch.chapter_number}
                    </span>
                    {ch.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </header>

      {/* Reading Sheet */}
      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <article
          className={
            isDark
              ? 'rounded-2xl border border-[#595279]/50 bg-[#303242] px-6 py-10 shadow-xl sm:px-12 sm:py-14'
              : 'rounded-2xl border border-[#B7A5D3]/45 bg-[#FCF7FD] px-6 py-10 shadow-[0_18px_40px_-24px_rgba(48,50,66,0.35)] sm:px-12 sm:py-14'
          }
        >
          <div className="mb-8 border-b border-[#B7A5D3]/35 pb-6 text-center">
            <p
              className={
                isDark
                  ? 'text-xs font-semibold uppercase tracking-[0.18em] text-[#D8AFDC]'
                  : 'text-xs font-semibold uppercase tracking-[0.18em] text-[#856D9F]'
              }
            >
              Chapter {chapter.chapter_number} · {navigation.position} of{' '}
              {navigation.total}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {chapter.title}
            </h1>
            <p
              className={
                isDark
                  ? 'mt-2 text-sm text-[#D8AFDC]/85'
                  : 'mt-2 text-sm text-[#595279]'
              }
            >
              {book.title} — {book.author}
            </p>
          </div>

          <div
            className={`space-y-6 font-serif ${FONT_SIZE_CLASSES[fontScale]}`}
          >
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {/* Chapter Footer Navigation */}
          <nav
            aria-label="Chapter navigation"
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#B7A5D3]/35 pt-6"
          >
            <Button
              variant="outline"
              onClick={() => goToChapter(navigation.prev_chapter_number)}
              disabled={!navigation.prev_chapter_number}
              className="gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Chapter
            </Button>

            <span
              className={
                isDark
                  ? 'inline-flex items-center gap-1.5 text-xs text-[#D8AFDC]'
                  : 'inline-flex items-center gap-1.5 text-xs text-[#69699A]'
              }
            >
              <BookOpen className="h-3.5 w-3.5" />
              {navigation.position} / {navigation.total}
            </span>

            <Button
              variant="primary"
              onClick={() => goToChapter(navigation.next_chapter_number)}
              disabled={!navigation.next_chapter_number}
              className="gap-2"
            >
              Next Chapter
              <ChevronRight className="h-4 w-4" />
            </Button>
          </nav>
        </article>
      </main>
    </div>
  );
}

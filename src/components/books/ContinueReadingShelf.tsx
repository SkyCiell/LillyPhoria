import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getPreviewForBook } from '../../data/bookPreviews';
import type { Book } from '../../types/database';
import { BookCover } from '../ui/BookCover';

interface ContinueReadingShelfProps {
  books: Book[];
}

interface ReadingEntry {
  book: Book;
  pageIndex: number;
  totalPages: number;
  chapterTitle: string;
  excerpt: string;
}

function readStoredPageIndex(bookId: number): number | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`lillyphoria_preview_${bookId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pageIndex?: unknown };
    return typeof parsed.pageIndex === 'number' && parsed.pageIndex >= 0
      ? Math.floor(parsed.pageIndex)
      : null;
  } catch {
    return null;
  }
}

export function ContinueReadingShelf({ books }: ContinueReadingShelfProps) {
  const readingEntries = useMemo<ReadingEntry[]>(() => {
    const entries: ReadingEntry[] = [];
    for (const book of books) {
      const savedPage = readStoredPageIndex(book.id);
      if (savedPage === null) continue;
      const preview = getPreviewForBook(book);
      const totalPages = Math.max(1, preview.pages.length);
      const safePage = Math.min(savedPage, totalPages - 1);
      const paragraphs = preview.pages[safePage] ?? [];
      entries.push({
        book,
        pageIndex: safePage,
        totalPages,
        chapterTitle: preview.chapterTitle,
        excerpt: paragraphs[0] ?? preview.introNote,
      });
    }
    return entries.slice(0, 2);
  }, [books]);

  if (readingEntries.length === 0) {
    return (
      <section
        aria-label="Continue Reading"
        className="rounded-xl border border-[#9884B7]/35 bg-[#FCF7FD] p-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
              Continue Reading
            </h2>
            <p className="mt-1 text-sm text-[#595279]">
              Open any book&apos;s preview reader to save your reading position
              and resume here.
            </p>
          </div>
          {books[0] ? (
            <Link
              to={`/books/${books[0].id}/preview`}
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] px-4 py-2 text-xs font-semibold text-[#303242] transition-colors hover:bg-[#E6C5E6]/70"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#595279]" aria-hidden="true" />
              <span>Start a Preview</span>
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Continue Reading" className="space-y-5">
      <h2 className="font-editorial text-3xl font-semibold text-[#303242]">
        Continue Reading
      </h2>

      <div className="grid gap-6 lg:grid-cols-2">
        {readingEntries.map((entry) => (
          <div
            key={entry.book.id}
            className="overflow-hidden rounded-md border border-[#9884B7]/55 bg-[#282639] p-1.5 shadow-[0_18px_36px_-14px_rgba(40,38,57,0.45)]"
          >
            <div className="grid grid-cols-1 overflow-hidden rounded-sm border-x-2 border-[#E7DAEC] sm:grid-cols-[0.85fr_1.15fr]">
              {/* Left Page: Cover & Saved Page Position */}
              <div className="flex flex-col justify-between border-b border-[#9884B7]/35 bg-[#30243F] p-4 text-[#FCF7FD] sm:border-r sm:border-b-0">
                <div className="mx-auto w-24 overflow-hidden rounded-xs border border-[#D8AFDC]/35 shadow-md">
                  <BookCover
                    coverUrl={entry.book.cover_url}
                    title={entry.book.title}
                    category={entry.book.type_name}
                    className="aspect-[2/3] w-full"
                  />
                </div>
                <div className="mt-3">
                  <p className="truncate font-editorial text-lg font-semibold text-[#FCF7FD]">
                    {entry.book.title}
                  </p>
                  <p className="truncate text-xs text-[#D8AFDC]">
                    {entry.book.author}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-[#E6C5E6]">
                    Saved at Page {entry.pageIndex + 1} of {entry.totalPages}
                  </p>
                </div>
              </div>

              {/* Right Page: Last Read Passage */}
              <div
                className="relative flex flex-col justify-between p-5 text-[#303242]"
                style={{
                  background:
                    'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                }}
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-[#282639]/18 to-transparent" />
                <div className="relative z-10">
                  <p className="text-[11px] font-medium text-[#595279]">
                    {entry.chapterTitle}
                  </p>
                  <p className="mt-2 line-clamp-4 font-editorial text-base leading-relaxed text-[#303242]">
                    {entry.excerpt}
                  </p>
                </div>

                <div className="relative z-10 mt-4 border-t border-[#9884B7]/25 pt-3">
                  <Link
                    to={`/books/${entry.book.id}/preview`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595279] hover:text-[#303242]"
                  >
                    <span>Continue Reading</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

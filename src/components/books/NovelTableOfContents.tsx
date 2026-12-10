import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Chapter, ReadingProgress } from '../../types/database';

interface NovelTableOfContentsProps {
  novelId: number;
  novelTitle: string;
  novelAuthor: string;
  chapters: Chapter[];
  progress?: ReadingProgress | null;
}

const CHAPTERS_PER_PAGE = 4;
const CHAPTERS_PER_SPREAD = CHAPTERS_PER_PAGE * 2;

export function NovelTableOfContents({
  novelId,
  novelTitle,
  novelAuthor,
  chapters,
  progress,
}: NovelTableOfContentsProps) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<1 | -1>(1);

  const spreads = useMemo(() => {
    const result: Chapter[][] = [];
    for (let i = 0; i < chapters.length; i += CHAPTERS_PER_SPREAD) {
      result.push(chapters.slice(i, i + CHAPTERS_PER_SPREAD));
    }
    return result.length > 0 ? result : [[]];
  }, [chapters]);

  const safeSpread = Math.min(spreadIndex, spreads.length - 1);
  const currentChapters = spreads[safeSpread] ?? [];
  const leftChapters = currentChapters.slice(0, CHAPTERS_PER_PAGE);
  const rightChapters = currentChapters.slice(CHAPTERS_PER_PAGE);

  const goToSpread = (next: number) => {
    if (next < 0 || next >= spreads.length || next === safeSpread) return;
    setTurnDirection(next > safeSpread ? 1 : -1);
    setSpreadIndex(next);
  };

  if (chapters.length === 0) {
    return (
      <div className="rounded-xl border border-[#B7A5D3]/45 bg-[#FCF7FD] px-6 py-8 text-center">
        <p className="font-display text-lg font-medium text-[#303242]">
          No chapters published yet
        </p>
        <p className="mt-1 text-sm text-[#595279]">
          Chapters added to this volume will appear in the Table of Contents.
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Novel Table of Contents" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#303242]">
            Table of Contents
          </h2>
          <p className="text-sm text-[#595279]">
            {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} in{' '}
            <span className="font-medium text-[#4A4566]">{novelTitle}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {progress?.chapter_number ? (
            <Link
              to={`/books/${novelId}/chapters/${progress.chapter_number}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#595279] px-4 py-2 text-xs font-semibold text-[#FCF7FD] transition-colors hover:bg-[#4A4566]"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Continue Ch. {progress.chapter_number}
            </Link>
          ) : chapters[0] ? (
            <Link
              to={`/books/${novelId}/chapters/${chapters[0].chapter_number}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#595279] px-4 py-2 text-xs font-semibold text-[#FCF7FD] transition-colors hover:bg-[#4A4566]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Start Chapter {chapters[0].chapter_number}
            </Link>
          ) : null}
        </div>
      </div>

      {/* Physical Two-Page Open Book Spread */}
      <div
        className="relative rounded-2xl border border-[#856D9F]/35 bg-[#4A4566] p-2.5 sm:p-4 shadow-[0_18px_40px_-18px_rgba(48,50,66,0.45)]"
        style={{ perspective: '1800px' }}
      >
        <div className="relative overflow-hidden rounded-xl border border-[#B7A5D3]/50 bg-[#FCF7FD]">
          {/* Center Spine Gutter */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-8 -translate-x-1/2 bg-gradient-to-r from-[#B7A5D3]/10 via-[#595279]/20 to-[#B7A5D3]/10 md:block z-10"
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={safeSpread}
              initial={{
                opacity: 0,
                rotateY: turnDirection > 0 ? 14 : -14,
                transformOrigin: turnDirection > 0 ? 'left center' : 'right center',
              }}
              animate={{
                opacity: 1,
                rotateY: 0,
                transformOrigin: 'center center',
              }}
              exit={{
                opacity: 0,
                rotateY: turnDirection > 0 ? -14 : 14,
                transformOrigin: turnDirection > 0 ? 'left center' : 'right center',
              }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="grid grid-cols-1 md:grid-cols-2"
            >
              {/* Left Page */}
              <div className="min-h-[300px] border-b border-[#D8AFDC]/40 bg-gradient-to-br from-[#FCF7FD] to-[#F7EAF7]/70 p-5 sm:p-7 md:border-b-0 md:border-r">
                <div className="mb-4 flex items-center justify-between border-b border-[#B7A5D3]/35 pb-2.5">
                  <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#69699A]">
                    {novelAuthor}
                  </span>
                  <span className="text-xs font-medium text-[#856D9F]">
                    Page {safeSpread * 2 + 1}
                  </span>
                </div>

                <ul className="divide-y divide-[#D8AFDC]/35">
                  {leftChapters.map((chapter) => {
                    const isLastRead =
                      progress?.chapter_number === chapter.chapter_number;
                    return (
                      <li key={chapter.id}>
                        <Link
                          to={`/books/${novelId}/chapters/${chapter.chapter_number}`}
                          className="group flex items-baseline justify-between gap-3 py-3 transition-colors hover:text-[#595279]"
                        >
                          <div className="min-w-0">
                            <span className="mr-2.5 font-display text-xs font-semibold uppercase tracking-wider text-[#856D9F]">
                              Ch. {chapter.chapter_number}
                            </span>
                            <span className="font-serif text-[15px] font-medium text-[#303242] group-hover:text-[#595279] group-hover:underline">
                              {chapter.title}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs font-medium text-[#69699A]">
                            {isLastRead ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[#E6C5E6]/65 px-2 py-0.5 text-[11px] font-semibold text-[#4A4566]">
                                <Bookmark className="h-3 w-3" />
                                Last read
                              </span>
                            ) : (
                              'Read →'
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Right Page */}
              <div className="min-h-[300px] bg-gradient-to-bl from-[#FCF7FD] to-[#F7EAF7]/70 p-5 sm:p-7">
                <div className="mb-4 flex items-center justify-between border-b border-[#B7A5D3]/35 pb-2.5">
                  <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#69699A]">
                    Contents
                  </span>
                  <span className="text-xs font-medium text-[#856D9F]">
                    Page {safeSpread * 2 + 2}
                  </span>
                </div>

                {rightChapters.length > 0 ? (
                  <ul className="divide-y divide-[#D8AFDC]/35">
                    {rightChapters.map((chapter) => {
                      const isLastRead =
                        progress?.chapter_number === chapter.chapter_number;
                      return (
                        <li key={chapter.id}>
                          <Link
                            to={`/books/${novelId}/chapters/${chapter.chapter_number}`}
                            className="group flex items-baseline justify-between gap-3 py-3 transition-colors hover:text-[#595279]"
                          >
                            <div className="min-w-0">
                              <span className="mr-2.5 font-display text-xs font-semibold uppercase tracking-wider text-[#856D9F]">
                                Ch. {chapter.chapter_number}
                              </span>
                              <span className="font-serif text-[15px] font-medium text-[#303242] group-hover:text-[#595279] group-hover:underline">
                                {chapter.title}
                              </span>
                            </div>
                            <span className="shrink-0 text-xs font-medium text-[#69699A]">
                              {isLastRead ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[#E6C5E6]/65 px-2 py-0.5 text-[11px] font-semibold text-[#4A4566]">
                                  <Bookmark className="h-3 w-3" />
                                  Last read
                                </span>
                              ) : (
                                'Read →'
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex h-48 flex-col items-center justify-center text-center">
                    <p className="font-serif text-sm italic text-[#69699A]">
                      End of Table of Contents
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Spread Page Navigation */}
        {spreads.length > 1 ? (
          <div className="mt-3 flex items-center justify-between px-2 text-xs text-[#FCF7FD]">
            <button
              type="button"
              onClick={() => goToSpread(safeSpread - 1)}
              disabled={safeSpread === 0}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors hover:bg-[#595279] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Pages
            </button>
            <span className="font-medium text-[#E6C5E6]">
              Spread {safeSpread + 1} of {spreads.length}
            </span>
            <button
              type="button"
              onClick={() => goToSpread(safeSpread + 1)}
              disabled={safeSpread >= spreads.length - 1}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors hover:bg-[#595279] disabled:opacity-40"
            >
              Next Pages
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

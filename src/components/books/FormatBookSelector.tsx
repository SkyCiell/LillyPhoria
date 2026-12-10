import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { BookType } from '../../types/database';

interface FormatBookSelectorProps {
  bookTypes: BookType[];
  selectedTypeId: number | 'all';
  onSelectType: (typeId: number | 'all') => void;
}

interface FormatOption {
  id: number | 'all';
  label: string;
}

export function FormatBookSelector({
  bookTypes,
  selectedTypeId,
  onSelectType,
}: FormatBookSelectorProps) {
  const prefersReducedMotion = useReducedMotion();
  const [turnTick, setTurnTick] = useState(0);
  const [turnDirection, setTurnDirection] = useState<1 | -1>(1);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const options = useMemo<FormatOption[]>(
    () => [
      { id: 'all', label: 'All Formats' },
      ...bookTypes.map((bt) => ({ id: bt.id, label: bt.name })),
    ],
    [bookTypes]
  );

  const splitIndex = Math.ceil(options.length / 2);
  const leftOptions = options.slice(0, splitIndex);
  const rightOptions = options.slice(splitIndex);

  const handleSelect = (nextId: number | 'all', index: number) => {
    if (nextId === selectedTypeId) return;
    const prevIndex = options.findIndex((opt) => opt.id === selectedTypeId);
    setTurnDirection(index >= prevIndex ? 1 : -1);
    setTurnTick((t) => t + 1);
    onSelectType(nextId);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const target = options[nextIndex];
      itemRefs.current[nextIndex]?.focus();
      if (target) {
        handleSelect(target.id, nextIndex);
      }
    }
  };

  if (bookTypes.length === 0) return null;

  const renderPageOption = (option: FormatOption, globalIndex: number) => {
    const isSelected = selectedTypeId === option.id;

    return (
      <button
        key={String(option.id)}
        ref={(el) => {
          itemRefs.current[globalIndex] = el;
        }}
        type="button"
        role="tab"
        aria-selected={isSelected}
        tabIndex={isSelected ? 0 : -1}
        onClick={() => handleSelect(option.id, globalIndex)}
        onKeyDown={(e) => handleKeyDown(e, globalIndex)}
        className={`group relative flex w-full items-center justify-between py-2 pl-4 pr-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#595279] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FCF7FD] ${
          isSelected
            ? 'text-[#303242]'
            : 'text-[#595279] hover:text-[#303242]'
        }`}
      >
        {/* Subtle Bookmark Ribbon Marker on active format */}
        <span
          aria-hidden="true"
          className={`absolute left-0 top-1/2 -translate-y-1/2 transition-all duration-300 ${
            isSelected
              ? 'h-5 w-1.5 rounded-r-sm bg-[#856D9F] opacity-100'
              : 'h-2 w-1 rounded-r-sm bg-[#B7A5D3]/60 opacity-0 group-hover:opacity-100'
          }`}
        />

        <span
          className={`font-serif text-sm sm:text-[15px] transition-all ${
            isSelected
              ? 'font-semibold underline decoration-[#9884B7] decoration-2 underline-offset-4'
              : 'font-normal group-hover:translate-x-0.5'
          }`}
        >
          {option.label}
        </span>

        {isSelected ? (
          <span
            aria-hidden="true"
            className="ml-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#595279]"
          />
        ) : null}
      </button>
    );
  };

  return (
    <div
      role="tablist"
      aria-label="Filter by book format"
      className="mx-auto w-full max-w-2xl"
      style={{ perspective: '1400px' }}
    >
      {/* Miniature Open Hardcover Book */}
      <div className="relative rounded-xl border border-[#4A4566]/80 bg-[#4A4566] p-1.5 sm:p-2 shadow-[0_14px_28px_-14px_rgba(48,50,66,0.5)]">
        {/* Subtle Layered Page Edges (left & right) */}
        <div className="relative overflow-hidden rounded-lg border border-[#B7A5D3]/60 bg-[#FCF7FD] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]">
          {/* Left & Right Paper Edge Depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-[#D8AFDC]/35 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-[#D8AFDC]/35 to-transparent"
          />

          {/* Center Spine & Page Fold */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-7 -translate-x-1/2 bg-gradient-to-r from-[#B7A5D3]/10 via-[#595279]/22 to-[#B7A5D3]/10 sm:block z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-[#4A4566]/25 sm:block z-10"
          />

          {/* Subtle Page-Turn Leaf Overlay on Format Change */}
          <AnimatePresence initial={false}>
            {turnTick > 0 && !prefersReducedMotion ? (
              <motion.div
                key={turnTick}
                aria-hidden="true"
                initial={{
                  opacity: 0.72,
                  rotateY: turnDirection > 0 ? 0 : -180,
                }}
                animate={{
                  opacity: 0,
                  rotateY: turnDirection > 0 ? -160 : 0,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                }}
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-1/2 bg-gradient-to-l from-[#F7EAF7] via-[#FCF7FD] to-[#E6C5E6]/50 shadow-md sm:block z-20"
              />
            ) : null}
          </AnimatePresence>

          {/* Two-Page Spread */}
          <div className="grid grid-cols-1 divide-y divide-[#D8AFDC]/40 sm:grid-cols-2 sm:divide-y-0">
            {/* Left Page */}
            <div className="bg-gradient-to-br from-[#FCF7FD] to-[#F7EAF7]/70 px-4 py-3 sm:border-r sm:border-[#D8AFDC]/40 sm:px-6 sm:py-4">
              <div className="divide-y divide-[#D8AFDC]/30">
                {leftOptions.map((opt, i) => renderPageOption(opt, i))}
              </div>
            </div>

            {/* Right Page */}
            <div className="bg-gradient-to-bl from-[#FCF7FD] to-[#F7EAF7]/70 px-4 py-3 sm:px-6 sm:py-4">
              <div className="divide-y divide-[#D8AFDC]/30">
                {rightOptions.map((opt, i) =>
                  renderPageOption(opt, splitIndex + i)
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

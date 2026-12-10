import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookCover } from '../ui/BookCover';

interface ShelfBookVolumeProps {
  title: string;
  author: string;
  category?: string;
  coverUrl?: string | null;
  heightClass?: string;
  isSelected: boolean;
  shiftDirection?: -1 | 0 | 1;
  index?: number;
  statusHint?: string;
  onSelect: () => void;
}

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ShelfBookVolume({
  title,
  author,
  category,
  coverUrl,
  heightClass = 'h-[172px] sm:h-[204px]',
  isSelected,
  shiftDirection = 0,
  index = 0,
  statusHint,
  onSelect,
}: ShelfBookVolumeProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const open = hovered && !isSelected && !prefersReducedMotion;

  return (
    <motion.button
      type="button"
      aria-pressed={isSelected}
      aria-label={`${title} by ${author}`}
      onClick={onSelect}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') setHovered(false);
      }}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{
        opacity: isSelected ? 0.42 : 1,
        x: prefersReducedMotion ? 0 : shiftDirection * 6,
        y: isSelected ? -14 : open ? -9 : 0,
        scale: isSelected ? 0.94 : 1,
      }}
      transition={{
        duration: 0.36,
        delay: hovered ? 0 : Math.min(index * 0.04, 0.22),
        ease: BOOK_EASE,
      }}
      style={{ perspective: '1000px' }}
      className="group relative shrink-0 text-left focus:outline-none"
    >
      <div
        className={`relative aspect-[2/3] w-auto ${heightClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back Hardcover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-r-sm rounded-l-[2px] border border-[#9884B7]/55 bg-[#282639] shadow-[0_14px_24px_-12px_rgba(40,38,57,0.55)]"
        />

        {/* Layered Page-Edge Thickness */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[3px] left-1 right-[-3px] rounded-r-[2px] border-r border-[#D4C8DA] bg-[#EAE0D5]"
          style={{ transform: 'translateZ(0.5px)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[2px] left-0.5 right-[-1px] rounded-r-[2px] border-r border-[#D4C8DA] bg-[#FAF6F0]"
          style={{ transform: 'translateZ(1px)' }}
        />

        {/* Inner Warm-Paper Page Glimpse */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 overflow-hidden rounded-r-[2px] border border-[#D4C8DA] p-2.5 text-[#303242]"
          style={{
            background:
              'linear-gradient(90deg, #EAE0D5 0%, #FAF6F0 18%, #FCF9F4 100%)',
            transform: 'translateZ(1.5px)',
          }}
        >
          <p className="line-clamp-2 font-editorial text-xs font-semibold leading-snug text-[#303242]">
            {title}
          </p>
          <div className="mt-2 space-y-1 opacity-45">
            <div className="h-px w-full bg-[#9884B7]" />
            <div className="h-px w-4/5 bg-[#9884B7]" />
          </div>
        </div>

        {/* Front Cover Opening Around Spine */}
        <motion.div
          aria-hidden="true"
          animate={{ rotateY: open ? -42 : 0 }}
          transition={{ duration: 0.4, ease: BOOK_EASE }}
          className="pointer-events-none absolute inset-0"
          style={{
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            zIndex: 12,
          }}
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-r-sm rounded-l-[2px] border border-[#9884B7]/55 bg-[#282639] shadow-[0_10px_20px_-10px_rgba(40,38,57,0.48)]"
            style={{
              transform: 'translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <BookCover
              coverUrl={coverUrl}
              title={title}
              category={category}
              className="h-full w-full pointer-events-none select-none"
            />
            <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3" />
          </div>
          <div
            className="absolute inset-0 rounded-l-sm rounded-r-[2px] border border-[#9884B7]/45 bg-[#30243F]"
            style={{
              transform: 'rotateY(180deg) translateZ(1px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          />
        </motion.div>
      </div>

      {/* Contact Shadow */}
      <div
        aria-hidden="true"
        className="mx-auto mt-1 h-1.5 w-11/12 rounded-full bg-[#282639]/35 blur-[2px]"
      />

      {statusHint ? (
        <p className="mt-1.5 max-w-[120px] truncate text-[11px] font-medium text-[#595279]">
          {statusHint}
        </p>
      ) : null}
    </motion.button>
  );
}

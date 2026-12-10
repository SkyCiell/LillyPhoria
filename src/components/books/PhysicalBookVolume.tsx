import { forwardRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookCover } from '../ui/BookCover';

interface PhysicalBookVolumeProps {
  coverUrl: string | null | undefined;
  title: string;
  category?: string;
  hidden?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'aspect-[2/3] w-full',
  md: 'aspect-[2/3] w-full',
  lg: 'aspect-[2/3] w-full',
};

const BOOK_HOVER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const PhysicalBookVolume = forwardRef<
  HTMLDivElement,
  PhysicalBookVolumeProps
>(
  (
    {
      coverUrl,
      title,
      category,
      hidden = false,
      size = 'md',
      className = '',
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const prefersReducedMotion = useReducedMotion();

    return (
      <div
        className={`${className}`}
        style={{ perspective: '1200px' }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            setIsOpen(true);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            setIsOpen(false);
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') {
            setIsOpen((prev) => !prev);
          }
        }}
      >
        <motion.div
          ref={ref}
          animate={{
            y: isOpen && !prefersReducedMotion ? -7 : 0,
            rotateY: isOpen && !prefersReducedMotion ? -8 : 0,
          }}
          transition={{ duration: 0.38, ease: BOOK_HOVER_EASE }}
          style={{ transformStyle: 'preserve-3d' }}
          className={`relative ${SIZE_CLASSES[size]} transition-opacity duration-200 ${
            hidden ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {/* Back Hardcover Board */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-r-sm rounded-l-xs border border-[#9884B7]/55 bg-[#282639] shadow-[0_18px_32px_-14px_rgba(40,38,57,0.58)]"
          />

          {/* Layered Paper Block Edges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[3px] left-1 right-[-2px] rounded-r-[2px] border-r border-[#C9B7D9] bg-[#EFE4F2]"
            style={{ transform: 'translateZ(0.4px)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[2px] left-0.5 right-[-1px] rounded-r-[2px] border-r border-[#B7A5D3]/75 bg-[#F7EAF7]"
            style={{ transform: 'translateZ(0.9px)' }}
          />

          {/* Revealed Inner Lavender-Cream Reading Page (visible when cover rotates open) */}
          <div
            aria-hidden="true"
            className="paper-folio pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 flex flex-col justify-between overflow-hidden rounded-r-[2px] border border-[#9884B7]/35 p-3.5 text-[#303242]"
            style={{ transform: 'translateZ(1.4px)' }}
          >
            {/* Inner spine shadow */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#282639]/22 via-[#595279]/8 to-transparent" />

            <div className="relative z-10 pl-1">
              <p className="text-[11px] font-medium text-[#595279]">
                {category || 'Volume'}
              </p>
              <p className="mt-1 line-clamp-3 font-editorial text-sm font-semibold leading-snug text-[#303242]">
                {title}
              </p>
              <div className="mt-3 space-y-1.5 opacity-55">
                <div className="h-px w-full bg-[#9884B7]/50" />
                <div className="h-px w-5/6 bg-[#9884B7]/40" />
                <div className="h-px w-4/6 bg-[#9884B7]/35" />
              </div>
            </div>
          </div>

          {/* Secondary Fanning Inner Paper Leaf */}
          <motion.div
            aria-hidden="true"
            className="paper-folio pointer-events-none absolute inset-y-0.5 left-0.5 right-0.5 rounded-r-[2px] border border-[#9884B7]/30 shadow-[-4px_2px_10px_-6px_rgba(40,38,57,0.3)]"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              zIndex: 6,
            }}
            animate={{
              rotateY: isOpen && !prefersReducedMotion ? -18 : 0,
            }}
            transition={{
              duration: 0.44,
              delay: isOpen ? 0.05 : 0,
              ease: BOOK_HOVER_EASE,
            }}
          />

          {/* 3D Rotating Front Cover Leaf */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              willChange: 'transform',
              zIndex: 10,
            }}
            animate={{
              rotateY: isOpen && !prefersReducedMotion ? -46 : 0,
            }}
            transition={{
              duration: 0.44,
              ease: BOOK_HOVER_EASE,
            }}
          >
            {/* Outer Front Cover Face */}
            <div
              className="absolute inset-0 overflow-hidden rounded-r-sm rounded-l-xs border border-[#9884B7]/50 bg-[#282639] shadow-[0_12px_24px_-12px_rgba(40,38,57,0.5)]"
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
                className="h-full w-full"
              />
              <div className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-3.5" />
            </div>

            {/* Inner Front Cover Lining */}
            <div
              className="absolute inset-0 rounded-l-sm rounded-r-xs border border-[#9884B7]/45 bg-[#282639]"
              style={{
                transform: 'rotateY(180deg) translateZ(1px)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            />
          </motion.div>
        </motion.div>
      </div>
    );
  }
);

PhysicalBookVolume.displayName = 'PhysicalBookVolume';

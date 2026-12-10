import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';

export interface BookDropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  keywords?: string;
  disabled?: boolean;
}

interface BookDropdownProps {
  id: string;
  label: string;
  value: string;
  options: BookDropdownOption[];
  onChange: (value: string) => void;
  searchable?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

const BOOK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const OPTIONS_PER_SPREAD = 8; // 4 on left page + 4 on right page
const OPTIONS_PER_PAGE = 4;
const OPEN_EVENT_NAME = 'lilly:book-dropdown-open';

export function BookDropdown({
  id,
  label,
  value,
  options,
  onChange,
  searchable = false,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options.',
  error,
  disabled = false,
  className = '',
}: BookDropdownProps) {
  const prefersReducedMotion = useReducedMotion();
  const instanceId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnKey, setTurnKey] = useState(0);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay =
        `${opt.label} ${opt.subtitle ?? ''} ${opt.keywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const totalSpreads = Math.max(
    1,
    Math.ceil(filteredOptions.length / OPTIONS_PER_SPREAD)
  );
  const safeSpreadIndex = Math.min(spreadIndex, totalSpreads - 1);

  const spreadStart = safeSpreadIndex * OPTIONS_PER_SPREAD;
  const spreadOptions = filteredOptions.slice(
    spreadStart,
    spreadStart + OPTIONS_PER_SPREAD
  );
  const leftPageOptions = spreadOptions.slice(0, OPTIONS_PER_PAGE);
  const rightPageOptions = spreadOptions.slice(OPTIONS_PER_PAGE);

  // Coordinate single open BookDropdown globally
  useEffect(() => {
    const handleOtherOpen = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (custom.detail !== instanceId) {
        setOpen(false);
      }
    };
    window.addEventListener(OPEN_EVENT_NAME, handleOtherOpen);
    return () => window.removeEventListener(OPEN_EVENT_NAME, handleOtherOpen);
  }, [instanceId]);

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(
      new CustomEvent<string>(OPEN_EVENT_NAME, { detail: instanceId })
    );
  }, [open, instanceId]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  // Sync spread & highlight when opening
  useEffect(() => {
    if (open) {
      const selectedIdx = filteredOptions.findIndex(
        (opt) => opt.value === value && !opt.disabled
      );
      const targetIdx = selectedIdx >= 0 ? selectedIdx : 0;
      setHighlightedIndex(targetIdx);
      setSpreadIndex(Math.floor(targetIdx / OPTIONS_PER_SPREAD));
      if (searchable) {
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 30);
      }
    } else {
      setQuery('');
    }
  }, [open, searchable]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectOption = (opt: BookDropdownOption | undefined) => {
    if (!opt || opt.disabled) return;
    setTurnKey((k) => k + 1);
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveHighlight = (delta: number) => {
    if (filteredOptions.length === 0) return;
    setHighlightedIndex((prev) => {
      let next = prev;
      for (let i = 0; i < filteredOptions.length; i++) {
        next = (next + delta + filteredOptions.length) % filteredOptions.length;
        if (!filteredOptions[next]?.disabled) {
          setSpreadIndex(Math.floor(next / OPTIONS_PER_SPREAD));
          return next;
        }
      }
      return prev;
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!open) setOpen(true);
        else moveHighlight(1);
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!open) setOpen(true);
        else moveHighlight(-1);
        break;
      }
      case 'Home': {
        if (open && filteredOptions.length > 0) {
          event.preventDefault();
          setHighlightedIndex(0);
          setSpreadIndex(0);
        }
        break;
      }
      case 'End': {
        if (open && filteredOptions.length > 0) {
          event.preventDefault();
          const last = filteredOptions.length - 1;
          setHighlightedIndex(last);
          setSpreadIndex(Math.floor(last / OPTIONS_PER_SPREAD));
        }
        break;
      }
      case 'Enter': {
        if (open) {
          event.preventDefault();
          selectOption(filteredOptions[highlightedIndex]);
        }
        break;
      }
      case ' ': {
        if (!searchable || !open) {
          event.preventDefault();
          if (!open) setOpen(true);
          else selectOption(filteredOptions[highlightedIndex]);
        }
        break;
      }
      case 'Escape': {
        if (open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
        break;
      }
    }
  };

  const renderPageOption = (option: BookDropdownOption, globalIdx: number) => {
    const isSelected = option.value === value;
    const isHighlighted = globalIdx === highlightedIndex;

    return (
      <li
        key={option.value}
        role="option"
        aria-selected={isSelected}
        aria-disabled={option.disabled}
        onMouseEnter={() => setHighlightedIndex(globalIdx)}
        onMouseDown={(e) => {
          e.preventDefault();
          selectOption(option);
        }}
        className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xs px-2 py-1.5 text-xs transition-colors ${
          option.disabled
            ? 'cursor-not-allowed opacity-45 text-[#595279]'
            : isSelected
              ? 'bg-[#E6C5E6]/65 font-semibold text-[#303242] underline decoration-[#595279] underline-offset-4'
              : isHighlighted
                ? 'bg-[#F7EAF7] text-[#303242]'
                : 'text-[#303242] hover:bg-[#F7EAF7]'
        }`}
      >
        <div className="min-w-0">
          <p className="truncate font-editorial text-sm font-semibold leading-snug">
            {option.label}
          </p>
          {option.subtitle ? (
            <p className="truncate text-[10px] text-[#595279]">
              {option.subtitle}
            </p>
          ) : null}
        </div>
        {isSelected ? (
          <Bookmark
            className="h-3.5 w-3.5 shrink-0 fill-[#9884B7] text-[#595279]"
            aria-hidden="true"
          />
        ) : null}
      </li>
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#303242]"
      >
        {label}
      </label>

      {/* Closed Miniature Book Trigger */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-listbox`}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className={`mt-1.5 flex min-h-11 w-full items-center justify-between gap-2 rounded-r-md rounded-l-[2px] border border-l-[4px] px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          error
            ? 'border-[#8F1D3A]/70 border-l-[#8F1D3A] bg-[#F7EAF7] text-[#303242]'
            : 'border-[#9884B7]/55 border-l-[#595279] bg-[#F7EAF7] text-[#303242] hover:border-[#595279] hover:bg-[#FCF7FD]'
        }`}
      >
        <span className="truncate">
          {selectedOption ? (
            <span className="font-medium">{selectedOption.label}</span>
          ) : (
            <span className="text-[#595279]">{placeholder}</span>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.22, ease: BOOK_EASE }}
          className="inline-flex shrink-0 text-[#595279]"
          aria-hidden="true"
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      {/* Opened Miniature 3D Book Popover */}
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.96 }
            }
            transition={{ duration: 0.22, ease: BOOK_EASE }}
            style={{ perspective: '1200px' }}
            className="absolute left-0 z-50 mt-2 w-[min(92vw,370px)] sm:w-[370px]"
          >
            {/* Miniature Hardcover Binding */}
            <div
              className="relative overflow-hidden rounded-md border border-[#9884B7]/60 bg-[#282639] p-1.5 shadow-[0_22px_44px_-14px_rgba(40,38,57,0.58)]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Inner Spread: Left & Right Warm Paper Pages */}
              <div
                id={`${id}-listbox`}
                role="listbox"
                aria-label={label}
                className="relative grid min-h-[168px] grid-cols-1 overflow-hidden rounded-sm border-x-2 border-[#E7DAEC] sm:grid-cols-2"
              >
                {/* Left Page */}
                <div
                  className="relative flex flex-col justify-between border-b border-[#9884B7]/25 p-2.5 sm:border-r sm:border-b-0"
                  style={{
                    background:
                      'linear-gradient(270deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                  }}
                >
                  <div>
                    {searchable ? (
                      <div className="relative mb-2">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-[#595279]"
                          aria-hidden="true"
                        />
                        <input
                          ref={searchInputRef}
                          type="search"
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value);
                            setSpreadIndex(0);
                            setHighlightedIndex(0);
                          }}
                          onKeyDown={handleKeyDown}
                          placeholder={searchPlaceholder}
                          aria-label={`Search ${label}`}
                          className="w-full rounded-xs border border-[#9884B7]/45 bg-[#F7EAF7] py-1 pr-2 pl-6 text-[11px] text-[#303242] placeholder:text-[#595279]/70 focus:border-[#595279] focus:outline-none"
                        />
                      </div>
                    ) : null}

                    {filteredOptions.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#595279]">
                        {emptyMessage}
                      </p>
                    ) : (
                      <ul className="space-y-0.5">
                        {leftPageOptions.map((opt, idx) =>
                          renderPageOption(opt, spreadStart + idx)
                        )}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Right Page */}
                <div
                  className="relative flex flex-col justify-between p-2.5"
                  style={{
                    background:
                      'linear-gradient(90deg, #E8DDD2 0%, #FAF6F0 14%, #FCF9F4 100%)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#282639]/14 to-transparent" />
                  <div className="relative z-10">
                    {rightPageOptions.length > 0 ? (
                      <ul className="space-y-0.5">
                        {rightPageOptions.map((opt, idx) =>
                          renderPageOption(
                            opt,
                            spreadStart + OPTIONS_PER_PAGE + idx
                          )
                        )}
                      </ul>
                    ) : filteredOptions.length > 0 ? (
                      <p className="py-3 text-[11px] italic text-[#595279]/85">
                        {selectedOption
                          ? `Selected: ${selectedOption.label}`
                          : 'Choose an option'}
                      </p>
                    ) : null}
                  </div>

                  {/* Multi-page Spread Navigation */}
                  {totalSpreads > 1 ? (
                    <div className="relative z-10 mt-2 flex items-center justify-between border-t border-[#9884B7]/25 pt-1.5 text-[11px] text-[#595279]">
                      <button
                        type="button"
                        aria-label="Previous option page"
                        disabled={safeSpreadIndex === 0}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSpreadIndex((s) => Math.max(0, s - 1));
                          setTurnKey((k) => k + 1);
                        }}
                        className="inline-flex items-center gap-0.5 font-semibold hover:text-[#303242] disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3 w-3" aria-hidden="true" />
                        <span>Prev</span>
                      </button>
                      <span className="tabular-nums">
                        {safeSpreadIndex + 1} / {totalSpreads}
                      </span>
                      <button
                        type="button"
                        aria-label="Next option page"
                        disabled={safeSpreadIndex >= totalSpreads - 1}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSpreadIndex((s) =>
                            Math.min(totalSpreads - 1, s + 1)
                          );
                          setTurnKey((k) => k + 1);
                        }}
                        className="inline-flex items-center gap-0.5 font-semibold hover:text-[#303242] disabled:opacity-35"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Cover-Opening Sweep Around Spine on Open */}
              {!prefersReducedMotion ? (
                <motion.div
                  aria-hidden="true"
                  initial={{ rotateY: 0, opacity: 1 }}
                  animate={{ rotateY: -165, opacity: 0 }}
                  transition={{ duration: 0.42, ease: BOOK_EASE }}
                  className="pointer-events-none absolute inset-y-1.5 right-1.5 w-[calc(50%-6px)] rounded-r-sm border border-[#9884B7]/60 bg-[#30243F]"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                  }}
                />
              ) : null}

              {/* Subtle Page-Turn Sweep When Flipping Spreads */}
              {!prefersReducedMotion && turnKey > 0 ? (
                <motion.div
                  key={`book-dd-turn-${turnKey}`}
                  aria-hidden="true"
                  initial={{ rotateY: 0, opacity: 0.9 }}
                  animate={{ rotateY: -160, opacity: 0 }}
                  transition={{ duration: 0.36, ease: BOOK_EASE }}
                  className="pointer-events-none absolute inset-y-1.5 right-1.5 hidden w-[calc(50%-6px)] rounded-r-sm border border-[#D4C8DA] bg-[#FAF6F0] sm:block"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                  }}
                />
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <p className="mt-1 text-xs font-medium text-[#8F1D3A]">{error}</p>
      ) : null}
    </div>
  );
}

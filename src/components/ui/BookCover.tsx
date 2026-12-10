import { useState } from 'react';

const TYPE_COVER_MAP: Record<string, string> = {
  'Light Novel': '/covers/cover-literature.svg',
  'Web Novel': '/covers/cover-science.svg',
  Manga: '/covers/cover-gothic.svg',
  Manhwa: '/covers/cover-cs.svg',
  Manhua: '/covers/cover-history.svg',
  'Donghua Novel': '/covers/cover-arts.svg',
};

export function getFallbackCover(bookType?: string): string {
  if (bookType && TYPE_COVER_MAP[bookType]) {
    return TYPE_COVER_MAP[bookType];
  }
  return '/covers/cover-gothic.svg';
}

export function BookCover({
  coverUrl,
  title,
  category,
  className = '',
}: {
  coverUrl: string | null | undefined;
  title: string;
  category?: string;
  className?: string;
}) {
  const fallback = getFallbackCover(category);
  const [failed, setFailed] = useState(false);

  const src = !failed && coverUrl ? coverUrl : fallback;

  return (
    <img
      src={src}
      alt={`Cover of ${title}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover transition-transform duration-300 ${
        className
      }`}
    />
  );
}

export function LilyHairlineDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center gap-3 ${className}`}
      aria-hidden="true"
    >
      <div className="h-px flex-1 bg-[#9884B7]/35" />
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        className="shrink-0 text-[#9884B7]"
      >
        <path
          d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="#D8AFDC"
          fillOpacity="0.65"
        />
      </svg>
      <div className="h-px flex-1 bg-[#9884B7]/35" />
    </div>
  );
}
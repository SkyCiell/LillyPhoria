import type { ReactNode } from 'react';
import { BookMarked, ShieldCheck, Sparkles } from 'lucide-react';
import { LilyHairlineDivider } from '../components/ui/BookCover';
import { Logo } from '../components/ui/Logo';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#F7EAF7] lg:grid lg:grid-cols-[minmax(360px,46%)_1fr]">
      {/* Left Dark Literary Editorial Panel */}
      <aside className="dark-panel relative flex flex-col justify-between overflow-hidden bg-[#282639] px-6 py-8 text-[#FCF7FD] sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#9884B7]/14 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#9884B7]/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <Logo variant="icon" size="md" />
          <p className="font-editorial text-2xl font-semibold tracking-wide text-[#FCF7FD]">
            LillyPhoria
          </p>
        </div>

        <div className="relative z-10 my-10 lg:my-0">
          <h1 className="font-editorial text-3xl font-semibold leading-tight text-[#FCF7FD] sm:text-5xl">
            Quiet shelves, verified loans, every volume accounted for.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#E6C5E6]/90">
            Browse school holdings, read preview chapters, request borrowing
            windows, and manage library circulation.
          </p>

          <div className="mt-8 space-y-3 border-t border-[#9884B7]/30 pt-6 text-sm text-[#FCF7FD]/90">
            <div className="flex items-center gap-3">
              <BookMarked className="h-4 w-4 shrink-0 text-[#D8AFDC]" aria-hidden="true" />
              <span>Real-time stock locking and atomic loan return tracking</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#D8AFDC]" aria-hidden="true" />
              <span>Role-isolated access enforced by JWT auth and server RBAC</span>
            </div>
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 shrink-0 text-[#D8AFDC]" aria-hidden="true" />
              <span>Interactive volume inspection and distraction-free previews</span>
            </div>
          </div>
        </div>

        <div />
      </aside>

      {/* Right Authentication Form Canvas */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="paper-folio w-full max-w-md rounded-sm border border-[#9884B7]/35 p-6 shadow-sm sm:p-8">
          <div className="mb-4">
            <Logo variant="primary" size="md" />
          </div>
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#303242]">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-[#595279]">{subtitle}</p>
          </div>

          <LilyHairlineDivider className="my-6" />

          {children}
        </div>
      </main>
    </div>
  );
}

import type { ReactNode } from 'react';
import {
  AlertCircle,
  BookOpen,
  Database,
  RefreshCw,
} from 'lucide-react';
import { Button } from './Button';

function BookPageLoaderIcon() {
  return (
    <div
      className="relative flex h-11 w-14 items-center justify-center"
      style={{ perspective: '240px' }}
      aria-hidden="true"
    >
      <div className="h-9 w-6 rounded-l-xs border border-[#9884B7]/60 bg-[#F7EAF7]" />
      <div className="h-9 w-6 rounded-r-xs border border-l-0 border-[#9884B7]/60 bg-[#FCF7FD]" />
      <div className="animate-book-loader-leaf absolute left-1/2 h-9 w-6 rounded-r-xs border border-[#9884B7]/70 bg-[#FCF7FD] shadow-xs" />
    </div>
  );
}

export function LoadingState({
  label = 'Loading library records...',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="paper-folio flex min-h-64 flex-col items-center justify-center rounded-sm border border-[#9884B7]/30 p-8 text-center"
    >
      <BookPageLoaderIcon />
      <p className="mt-4 font-editorial text-lg font-medium text-[#303242]">
        {label}
      </p>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="dark-panel flex flex-col items-start gap-4 rounded-sm border border-[#9884B7]/45 bg-[#282639] p-6 text-[#FCF7FD]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D8AFDC]" aria-hidden="true" />
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#FCF7FD]">
            {title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#E6C5E6]">
            {message}
          </p>
        </div>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={onRetry}
        >
          Try Again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="paper-folio flex flex-col items-center justify-center rounded-sm border border-[#9884B7]/30 p-8 text-center">
      <div
        className="flex h-13 w-13 items-center justify-center rounded-sm border border-[#9884B7]/45 bg-[#F7EAF7] text-[#595279]"
        aria-hidden="true"
      >
        {icon ?? <BookOpen className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 font-editorial text-2xl font-semibold text-[#303242]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#595279]">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function MySqlSetupNotice({
  diagnosticMessage,
}: {
  diagnosticMessage?: string | null;
}) {
  return (
    <div className="paper-folio mx-auto max-w-2xl rounded-sm border border-[#9884B7]/40 p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-4">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#282639] text-[#D8AFDC]"
          aria-hidden="true"
        >
          <Database className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-editorial text-2xl font-semibold text-[#303242]">
            Connect Your MySQL Database
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4A4566]">
            This application connects to a local MySQL 8.0 database via the
            Express API server with zero mock data. Update your MySQL
            credentials in{' '}
            <code className="rounded bg-[#F7EAF7] px-1.5 py-0.5 font-mono text-xs text-[#303242]">
              .env
            </code>
            , initialize the schema, and run{' '}
            <code className="rounded bg-[#F7EAF7] px-1.5 py-0.5 font-mono text-xs text-[#303242]">
              npm run dev
            </code>
            .
          </p>

          {diagnosticMessage ? (
            <div className="mt-3 rounded-sm border border-[#8F1D3A]/30 bg-[#FCE7EC] px-3.5 py-2.5 text-xs font-medium text-[#8F1D3A]">
              Status: {diagnosticMessage}
            </div>
          ) : null}

          <pre className="mt-4 overflow-x-auto rounded-sm bg-[#282639] p-4 font-mono text-xs leading-relaxed text-[#E6C5E6]">
            {`MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your-mysql-password
MYSQL_DATABASE=digital_library`}
          </pre>

          <p className="mt-3 text-sm leading-relaxed text-[#4A4566]">
            Run <code className="font-mono font-semibold text-[#303242]">npm run db:setup</code> (or execute{' '}
            <code className="font-mono font-semibold text-[#303242]">database/schema.sql</code> and{' '}
            <code className="font-mono font-semibold text-[#303242]">database/seed.sql</code> in MySQL
            Workbench), then restart <code className="font-mono font-semibold text-[#303242]">npm run dev</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import type { TransactionDisplayStatus } from '../../types/database';

interface StatusBadgeProps {
  status: TransactionDisplayStatus;
  returnedLate?: boolean;
}

export function StatusBadge({ status, returnedLate = false }: StatusBadgeProps) {
  if (status === 'returned' && returnedLate) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#8F1D3A]/30 bg-[#FCE7EC] px-2.5 py-1 text-xs font-semibold text-[#8F1D3A]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Returned Late</span>
      </span>
    );
  }

  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#9884B7]/50 bg-[#F5DCF4] px-2.5 py-1 text-xs font-semibold text-[#595279]">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Pending Review</span>
        </span>
      );
    case 'borrowed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#9884B7]/45 bg-[#EAE1F3] px-2.5 py-1 text-xs font-semibold text-[#303242]">
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Borrowed</span>
        </span>
      );
    case 'returned':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1D5A3A]/30 bg-[#E3F3EA] px-2.5 py-1 text-xs font-semibold text-[#1D5A3A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Returned</span>
        </span>
      );
    case 'overdue':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#8F1D3A]/35 bg-[#FCE7EC] px-2.5 py-1 text-xs font-semibold text-[#8F1D3A]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Overdue</span>
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#9884B7]/35 bg-[#EAE5DB] px-2.5 py-1 text-xs font-semibold text-[#4A4566]">
          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Rejected</span>
        </span>
      );
  }
}

export function StockStatusChip({
  available,
  stock,
}: {
  available: number;
  stock: number;
}) {
  const isAvailable = available > 0;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${
        isAvailable
          ? 'border-[#1D5A3A]/30 bg-[#E3F3EA] text-[#1D5A3A]'
          : 'border-[#8F1D3A]/30 bg-[#FCE7EC] text-[#8F1D3A]'
      }`}
    >
      {isAvailable ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>
        {isAvailable ? `${available} / ${stock} available` : 'Out of stock'}
      </span>
    </span>
  );
}

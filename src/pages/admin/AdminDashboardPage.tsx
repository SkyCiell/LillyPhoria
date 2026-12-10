import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookCopy,
  BookOpen,
  Check,
  Clock,
  Plus,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  approveBorrow,
  getAdminDashboardSummary,
  rejectBorrow,
  returnBook,
} from '../../services/transactionService';
import {
  formatDate,
  getDaysDeltaFromDue,
  getEffectiveStatus,
  isReturnedLate,
} from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type {
  AdminDashboardSummary,
  TransactionWithRelations,
} from '../../types/database';
import {
  CategoryStockChart,
  DailyCirculationChart,
} from '../../components/charts/CirculationCharts';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function AdminDashboardPage() {
  const toast = useToast();
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    type: 'approve' | 'reject' | 'return';
    tx: TransactionWithRelations;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load administrative metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    try {
      const title = pendingAction.tx.book?.title ?? 'Book';
      if (pendingAction.type === 'approve') {
        await approveBorrow(pendingAction.tx.id);
        toast.success('Borrowing approved', `"${title}" is now marked as borrowed.`);
      } else if (pendingAction.type === 'reject') {
        await rejectBorrow(pendingAction.tx.id);
        toast.info('Request rejected', `Borrow request for "${title}" was rejected.`);
      } else {
        await returnBook(pendingAction.tx.id);
        toast.success('Return recorded', `"${title}" stock has been restored.`);
      }
      setPendingAction(null);
      await loadDashboard();
    } catch (err) {
      toast.error('Operation failed', getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return <LoadingState label="Compiling library circulation analytics..." />;
  }

  if (error || !summary) {
    return (
      <ErrorState
        title="Admin dashboard unavailable"
        message={error ?? 'Unable to query summary statistics.'}
        onRetry={() => {
          void loadDashboard();
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-[#B68ADB]/40 pb-4 sm:flex-row sm:items-end">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Library Overview
        </h1>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/transactions"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] px-4 py-2 text-sm font-medium text-[#49345F] hover:bg-[#FCF7FD]"
          >
            <Clock className="h-4 w-4 text-[#62427F]" aria-hidden="true" />
            Manage Transactions
          </Link>
          <Link
            to="/admin/books/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#7B51A6] px-4 py-2 text-sm font-medium text-white hover:bg-[#62427F]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Book
          </Link>
        </div>
      </header>

      <section
        aria-label="Key circulation metrics"
        className="dark-panel grid gap-4 rounded-2xl border border-[#9065BB]/45 bg-[#30243F] p-5 text-[#F6EAFB] sm:grid-cols-2 xl:grid-cols-4 sm:p-6"
      >
        <div className="rounded-xl border border-[#9065BB]/30 bg-[#49345F]/45 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#C69BE8]">
            <span>Cataloged Volumes</span>
            <BookCopy className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-editorial text-4xl font-semibold text-[#FCF7FD] tabular-nums">
            {summary.totalBooks}
          </p>
          <p className="mt-1 text-xs text-[#F0CDEB]/85 tabular-nums">
            {summary.availableCopies} of {summary.totalCopies} copies on shelf
          </p>
        </div>

        <div className="rounded-xl border border-[#9065BB]/30 bg-[#49345F]/45 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#C69BE8]">
            <span>Student Members</span>
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-editorial text-4xl font-semibold text-[#FCF7FD] tabular-nums">
            {summary.totalMembers}
          </p>
          <p className="mt-1 text-xs text-[#F0CDEB]/85 tabular-nums">
            {summary.returnedCount} completed returns recorded
          </p>
        </div>

        <div className="rounded-xl border border-[#9065BB]/30 bg-[#49345F]/45 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#C69BE8]">
            <span>Currently Borrowed</span>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-editorial text-4xl font-semibold text-[#FCF7FD] tabular-nums">
            {summary.currentlyBorrowed}
          </p>
          <p className="mt-1 text-xs text-[#F0CDEB]/85 tabular-nums">
            {summary.pendingCount} awaiting approval
          </p>
        </div>

        <div className="rounded-xl border border-[#F0CDEB]/35 bg-[#49345F]/75 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#F0CDEB]">
            <span>Overdue Books</span>
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-editorial text-4xl font-semibold text-[#F0CDEB] tabular-nums">
            {summary.overdueCount}
          </p>
          <p className="mt-1 text-xs text-[#F6EAFB]/85 tabular-nums">
            {summary.lateReturnsCount} historical late returns
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
                Pending Borrow Requests
              </h2>
              <p className="text-xs text-[#62427F]">
                Verify requests to issue volumes and decrement shelf stock.
              </p>
            </div>
            <Link
              to="/admin/transactions?status=pending"
              className="text-xs font-semibold text-[#62427F] underline underline-offset-4"
            >
              View all
            </Link>
          </div>

          {summary.pendingTransactions.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Verification queue is clear"
                description="All student borrowing requests have been reviewed."
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#B68ADB]/30">
              {summary.pendingTransactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#30243F]">
                      {tx.book?.title ?? 'Unknown book'}
                    </p>
                    <p className="truncate text-xs text-[#62427F]">
                      Requested by {tx.user?.full_name ?? 'Member'} | Due{' '}
                      {formatDate(tx.due_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Check className="h-3.5 w-3.5" />}
                      onClick={() => setPendingAction({ type: 'approve', tx })}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<X className="h-3.5 w-3.5" />}
                      onClick={() => setPendingAction({ type: 'reject', tx })}
                    >
                      Reject
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
                Overdue Returns Queue
              </h2>
              <p className="text-xs text-[#62427F]">
                Active loans past their scheduled return date.
              </p>
            </div>
            <Link
              to="/admin/returns"
              className="text-xs font-semibold text-[#62427F] underline underline-offset-4"
            >
              Return desk
            </Link>
          </div>

          {summary.overdueTransactions.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No overdue loans"
                description="All currently borrowed volumes are within their due window."
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#B68ADB]/30">
              {summary.overdueTransactions.map((tx) => {
                const overdueDays = Math.abs(getDaysDeltaFromDue(tx.due_date));
                return (
                  <li
                    key={tx.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#30243F]">
                        {tx.book?.title ?? 'Unknown book'}
                      </p>
                      <p className="truncate text-xs font-medium text-[#8F1D3A] tabular-nums">
                        {tx.user?.full_name ?? 'Member'} | {overdueDays}d overdue (Due{' '}
                        {formatDate(tx.due_date)})
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={() => setPendingAction({ type: 'return', tx })}
                    >
                      Record Return
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DailyCirculationChart data={summary.circulationTrend} />
        <CategoryStockChart categories={summary.categoryDistribution} />
      </div>

      <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
              Recent Circulation Transactions
            </h2>
            <p className="text-xs text-[#62427F]">
              Latest borrowing requests, approvals, and returns recorded in MySQL.
            </p>
          </div>
          <Link
            to="/admin/transactions"
            className="text-xs font-semibold text-[#62427F] underline underline-offset-4"
          >
            Open full transaction ledger
          </Link>
        </div>

        {summary.recentTransactions.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No transactions recorded yet"
              description="Transactions will populate here once students request books or librarians issue loans."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 text-xs font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Book</th>
                  <th className="py-3 pr-4">Borrow Date</th>
                  <th className="py-3 pr-4">Due Date</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {summary.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F6EAFB]/75">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#30243F]">
                        {tx.user?.full_name ?? 'Member'}
                      </p>
                      <p className="text-xs text-[#62427F]">
                        {tx.user?.student_number
                          ? `${tx.user.student_number} | `
                          : ''}
                        {tx.user?.email}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#30243F]">
                        {tx.book?.title ?? 'Book'}
                      </p>
                      <p className="text-[11px] text-[#62427F]">
                        {tx.book?.type_name}
                        {tx.book?.isbn ? (
                          <span className="ml-1.5 font-mono">
                            ({tx.book.isbn})
                          </span>
                        ) : null}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#49345F] tabular-nums">
                      {formatDate(tx.borrowing_date)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#49345F] tabular-nums">
                      {formatDate(tx.due_date)}
                    </td>
                    <td className="py-3">
                      <StatusBadge
                        status={getEffectiveStatus(tx)}
                        returnedLate={isReturnedLate(tx)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        loading={actionBusy}
        variant={pendingAction?.type === 'reject' ? 'danger' : 'primary'}
        title={
          pendingAction?.type === 'approve'
            ? 'Approve Borrowing Request'
            : pendingAction?.type === 'reject'
              ? 'Reject Borrowing Request'
              : 'Record Book Return'
        }
        message={
          pendingAction?.type === 'approve'
            ? `Issue "${pendingAction.tx.book?.title ?? 'Book'}" to ${pendingAction.tx.user?.full_name ?? 'Member'} and decrement available stock by 1?`
            : pendingAction?.type === 'reject'
              ? `Reject the borrowing request from ${pendingAction?.tx.user?.full_name ?? 'Member'} for "${pendingAction?.tx.book?.title ?? 'Book'}"?`
              : `Confirm that "${pendingAction?.tx.book?.title ?? 'Book'}" has been returned by ${pendingAction?.tx.user?.full_name ?? 'Member'}?`
        }
        confirmLabel={
          pendingAction?.type === 'approve'
            ? 'Approve & Issue'
            : pendingAction?.type === 'reject'
              ? 'Reject Request'
              : 'Confirm Return'
        }
      />
    </div>
  );
}

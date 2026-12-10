import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Search } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { getAllTransactions, returnBook } from '../../services/transactionService';
import {
  formatDate,
  formatDateTime,
  getDaysDeltaFromDue,
  getEffectiveStatus,
  isReturnedLate,
} from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type { TransactionWithRelations } from '../../types/database';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

type ReturnTab = 'awaiting' | 'completed';

export function ReturnManagementPage() {
  const toast = useToast();

  const [tab, setTab] = useState<ReturnTab>('awaiting');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState<TransactionWithRelations[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [returningTx, setReturningTx] =
    useState<TransactionWithRelations | null>(null);
  const [returningBusy, setReturningBusy] = useState(false);

  const pageSize = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadReturns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'awaiting') {
        const result = await getAllTransactions({
          search: debouncedSearch,
          status: overdueOnly ? 'overdue' : 'borrowed',
          overdueOnly,
          sortBy: 'due_asc',
          page,
          pageSize,
        });
        setRecords(result.data);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      } else {
        const result = await getAllTransactions({
          search: debouncedSearch,
          status: 'returned',
          sortBy: 'created_desc',
          page,
          pageSize,
        });
        setRecords(result.data);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load return circulation records.'));
    } finally {
      setLoading(false);
    }
  }, [tab, debouncedSearch, overdueOnly, page]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleConfirmReturn = async () => {
    if (!returningTx) return;
    setReturningBusy(true);
    try {
      await returnBook(returningTx.id);
      toast.success(
        'Book return recorded',
        `"${returningTx.book?.title ?? 'Book'}" stock has been restored atomically.`
      );
      setReturningTx(null);
      await loadReturns();
    } catch (err) {
      toast.error('Return failed', getErrorMessage(err));
    } finally {
      setReturningBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#B68ADB]/40 pb-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Return Management
        </h1>
      </header>

      <div className="flex flex-col gap-4 rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Return desk views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'awaiting'}
            onClick={() => {
              setTab('awaiting');
              setPage(1);
            }}
            className={`min-h-11 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'awaiting'
                ? 'bg-[#30243F] text-[#F0CDEB]'
                : 'border border-[#9065BB]/45 bg-[#F6EAFB] text-[#49345F] hover:bg-[#EBDCF7]'
            }`}
          >
            Awaiting Return
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'completed'}
            onClick={() => {
              setTab('completed');
              setOverdueOnly(false);
              setPage(1);
            }}
            className={`min-h-11 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'completed'
                ? 'bg-[#30243F] text-[#F0CDEB]'
                : 'border border-[#9065BB]/45 bg-[#F6EAFB] text-[#49345F] hover:bg-[#EBDCF7]'
            }`}
          >
            Completed Returns
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {tab === 'awaiting' ? (
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#9065BB]/45 bg-[#F6EAFB] px-3.5 py-2 text-xs font-semibold text-[#49345F]">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[#62427F]"
              />
              <span>Overdue Only</span>
            </label>
          ) : null}

          <div className="relative min-w-64">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#62427F]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search returns by member or book"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or book..."
              className="min-h-11 w-full rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] py-2 pr-3 pl-9 text-sm text-[#30243F]"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Checking return records..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadReturns();
          }}
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title={
            tab === 'awaiting'
              ? 'No active loans awaiting return'
              : 'No completed returns found'
          }
          description={
            tab === 'awaiting'
              ? 'All borrowed books matching your search have already been returned.'
              : 'Returned books will be logged here once borrowers check them back in.'
          }
        />
      ) : (
        <div className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 text-xs font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-3 pr-4">Borrower</th>
                  <th className="py-3 pr-4">Book</th>
                  <th className="py-3 pr-4">Borrowed</th>
                  <th className="py-3 pr-4">Due Date</th>
                  {tab === 'completed' ? (
                    <th className="py-3 pr-4">Actual Return</th>
                  ) : null}
                  <th className="py-3 pr-4">Status</th>
                  {tab === 'awaiting' ? (
                    <th className="py-3 text-right">Action</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {records.map((tx) => {
                  const effective = getEffectiveStatus(tx);
                  const late = isReturnedLate(tx);
                  const daysDelta = getDaysDeltaFromDue(tx.due_date);

                  return (
                    <tr key={tx.id} className="hover:bg-[#F6EAFB]/75">
                      <td className="py-3.5 pr-4">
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
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-[#30243F]">
                          {tx.book?.title ?? 'Book'}
                        </p>
                        <p className="text-[11px] text-[#62427F]">
                          {tx.book?.type_name}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#49345F] tabular-nums">
                        {formatDate(tx.borrowing_date)}
                      </td>
                      <td className="py-3.5 pr-4 text-xs tabular-nums">
                        <span
                          className={
                            effective === 'overdue'
                              ? 'font-semibold text-[#8F1D3A]'
                              : 'text-[#49345F]'
                          }
                        >
                          {formatDate(tx.due_date)}
                        </span>
                        {tab === 'awaiting' && effective === 'overdue' ? (
                          <p className="text-[11px] font-semibold text-[#8F1D3A]">
                            {Math.abs(daysDelta)}d overdue
                          </p>
                        ) : null}
                      </td>
                      {tab === 'completed' ? (
                        <td className="py-3.5 pr-4 text-xs text-[#49345F] tabular-nums">
                          {formatDateTime(tx.return_date)}
                        </td>
                      ) : null}
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={effective} returnedLate={late} />
                      </td>
                      {tab === 'awaiting' ? (
                        <td className="py-3.5 text-right">
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<RotateCcw className="h-3.5 w-3.5" />}
                            onClick={() => setReturningTx(tx)}
                          >
                            Record Return
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(returningTx)}
        onClose={() => setReturningTx(null)}
        onConfirm={handleConfirmReturn}
        loading={returningBusy}
        variant="primary"
        title="Confirm Book Check-In"
        message={`Record the return of "${returningTx?.book?.title ?? 'Book'}" from ${returningTx?.user?.full_name ?? 'Member'}? The transaction status will update to Returned and available stock will increase by 1.`}
        confirmLabel="Confirm Check-In"
      />
    </div>
  );
}

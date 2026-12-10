import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Clock, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { listAllAvailableBooks } from '../../services/bookService';
import { listAllStudents } from '../../services/memberService';
import {
  adminCreateBorrowing,
  approveBorrow,
  getAllTransactions,
  rejectBorrow,
  returnBook,
} from '../../services/transactionService';
import {
  formatDate,
  getDefaultDueDateInput,
  getEffectiveStatus,
  isReturnedLate,
  toDateInputValue,
} from '../../lib/date';
import {
  adminCreateBorrowSchema,
  type AdminCreateBorrowValues,
} from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import type {
  Book,
  Profile,
  TransactionDisplayStatus,
  TransactionWithRelations,
} from '../../types/database';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { QuantitySelector } from '../../components/ui/QuantitySelector';
import { SearchableSelectDropdown } from '../../components/ui/SearchableSelectDropdown';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function TransactionManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus =
    (searchParams.get('status') as TransactionDisplayStatus | 'all' | null) ??
    'all';
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | TransactionDisplayStatus
  >(initialStatus);
  const [sortBy, setSortBy] = useState<'created_desc' | 'due_asc' | 'due_desc'>(
    'created_desc'
  );
  const [page, setPage] = useState(1);

  const [transactions, setTransactions] = useState<TransactionWithRelations[]>(
    []
  );
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    type: 'approve' | 'reject' | 'return';
    tx: TransactionWithRelations;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [membersList, setMembersList] = useState<Profile[]>([]);
  const [availableBooks, setAvailableBooks] = useState<Book[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [bookFormatFilter, setBookFormatFilter] = useState<string>('all');
  const [bookYearFilter, setBookYearFilter] = useState<string>('all');

  const pageSize = 10;
  const todayDate = toDateInputValue(new Date());
  const minDate = toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const maxDate = toDateInputValue(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  const createForm = useForm<AdminCreateBorrowValues>({
    resolver: zodResolver(adminCreateBorrowSchema),
    defaultValues: {
      userId: 0,
      bookId: 0,
      borrowingDate: todayDate,
      dueDate: getDefaultDueDateInput(7),
      quantity: 1,
      borrowerName: '',
      borrowerEmail: '',
    },
  });

  const watchedUserId = createForm.watch('userId');
  const watchedBookId = createForm.watch('bookId');
  const watchedBorrowingDate = createForm.watch('borrowingDate');
  const watchedQuantity = createForm.watch('quantity');

  const selectedMember = useMemo(
    () => membersList.find((m) => m.id === Number(watchedUserId)) ?? null,
    [membersList, watchedUserId]
  );

  const bookFormatOptions = useMemo(() => {
    const uniqueFormats = Array.from(
      new Set(
        availableBooks
          .map((b) => b.type_name)
          .filter((name): name is string => Boolean(name))
      )
    ).sort();
    return [
      { value: 'all', label: 'All Formats' },
      ...uniqueFormats.map((name) => ({ value: name, label: name })),
    ];
  }, [availableBooks]);

  const bookYearOptions = useMemo(() => {
    const uniqueYears = Array.from(
      new Set(
        availableBooks
          .map((b) => b.release_year)
          .filter((y): y is number => typeof y === 'number' && y >= 1901)
      )
    ).sort((a, b) => b - a);
    return [
      { value: 'all', label: 'All Publication Years' },
      ...uniqueYears.map((y) => ({ value: String(y), label: String(y) })),
    ];
  }, [availableBooks]);

  const filteredAvailableBooks = useMemo(() => {
    return availableBooks.filter((b) => {
      if (bookFormatFilter !== 'all' && b.type_name !== bookFormatFilter) {
        return false;
      }
      if (
        bookYearFilter !== 'all' &&
        String(b.release_year ?? '') !== bookYearFilter
      ) {
        return false;
      }
      return true;
    });
  }, [availableBooks, bookFormatFilter, bookYearFilter]);

  const selectedBook = useMemo(
    () => availableBooks.find((b) => b.id === Number(watchedBookId)) ?? null,
    [availableBooks, watchedBookId]
  );

  const dynamicDueBounds = useMemo(() => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(watchedBorrowingDate)
      ? new Date(`${watchedBorrowingDate}T00:00:00`)
      : new Date();
    if (Number.isNaN(base.getTime())) {
      return { min: minDate, max: maxDate };
    }
    const minObj = new Date(base);
    minObj.setDate(minObj.getDate() + 1);
    const maxObj = new Date(base);
    maxObj.setDate(maxObj.getDate() + 30);
    return {
      min: toDateInputValue(minObj),
      max: toDateInputValue(maxObj),
    };
  }, [watchedBorrowingDate, minDate, maxDate]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAllTransactions({
        search: debouncedSearch,
        status: statusFilter,
        sortBy,
        page,
        pageSize,
      });
      setTransactions(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load borrowing transactions.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sortBy, page]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const openCreateLoanModal = async () => {
    setCreateOpen(true);
    setLoadingOptions(true);
    setBookFormatFilter('all');
    setBookYearFilter('all');
    try {
      const [students, books] = await Promise.all([
        listAllStudents(),
        listAllAvailableBooks(),
      ]);
      setMembersList(students);
      setAvailableBooks(books);
      const firstStudent = students[0];
      createForm.reset({
        userId: firstStudent?.id ?? 0,
        bookId: books[0]?.id ?? 0,
        borrowingDate: todayDate,
        dueDate: getDefaultDueDateInput(7),
        quantity: 1,
        borrowerName: firstStudent?.full_name ?? '',
        borrowerEmail: firstStudent?.email ?? '',
      });
    } catch (err) {
      toast.error('Failed to load form options', getErrorMessage(err));
      setCreateOpen(false);
    } finally {
      setLoadingOptions(false);
    }
  };

  const onCreateDirectLoan = async (values: AdminCreateBorrowValues) => {
    try {
      await adminCreateBorrowing({
        userId: values.userId,
        bookId: values.bookId,
        dueDate: values.dueDate,
      });
      toast.success(
        'Loan issued',
        'Book checked out and available stock updated atomically.'
      );
      setCreateOpen(false);
      await loadTransactions();
    } catch (err) {
      toast.error('Unable to issue loan', getErrorMessage(err));
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    try {
      const title = pendingAction.tx.book?.title ?? 'Book';
      if (pendingAction.type === 'approve') {
        await approveBorrow(pendingAction.tx.id);
        toast.success('Borrowing verified', `"${title}" issued to borrower.`);
      } else if (pendingAction.type === 'reject') {
        await rejectBorrow(pendingAction.tx.id);
        toast.info('Request rejected', `Pending request for "${title}" rejected.`);
      } else {
        await returnBook(pendingAction.tx.id);
        toast.success('Return recorded', `"${title}" returned to shelf stock.`);
      }
      setPendingAction(null);
      await loadTransactions();
    } catch (err) {
      toast.error('Transaction update failed', getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#B68ADB]/40 pb-4 sm:flex-row sm:items-end">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Transaction Management
        </h1>

        <Button
          variant="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => {
            void openCreateLoanModal();
          }}
        >
          Issue Direct Loan
        </Button>
      </header>

      <section className="grid gap-3 rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="tx-search"
            className="block text-xs font-semibold text-[#30243F]"
          >
            Search Member, Student No., Book, or ISBN
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#62427F]"
              aria-hidden="true"
            />
            <input
              id="tx-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or book..."
              className="min-h-11 w-full rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] py-2 pr-3 pl-9 text-sm text-[#30243F]"
            />
          </div>
        </div>

        <SelectDropdown
          id="tx-status-filter"
          label="Transaction Status"
          value={statusFilter}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'pending', label: 'Pending Review' },
            { value: 'borrowed', label: 'Borrowed' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'returned', label: 'Returned' },
            { value: 'rejected', label: 'Rejected' },
          ]}
          onChange={(val) => {
            const next = val as 'all' | TransactionDisplayStatus;
            setStatusFilter(next);
            setPage(1);
            if (next === 'all') {
              setSearchParams({}, { replace: true });
            } else {
              setSearchParams({ status: next }, { replace: true });
            }
          }}
        />

        <SelectDropdown
          id="tx-sort"
          label="Sort Order"
          value={sortBy}
          options={[
            { value: 'created_desc', label: 'Newest First' },
            { value: 'due_asc', label: 'Earliest Due Date' },
            { value: 'due_desc', label: 'Latest Due Date' },
          ]}
          onChange={(val) => {
            setSortBy(val as 'created_desc' | 'due_asc' | 'due_desc');
            setPage(1);
          }}
        />
      </section>

      {loading ? (
        <LoadingState label="Loading circulation transactions..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadTransactions();
          }}
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No transactions match these criteria"
          description="Adjust the status filter or issue a direct desk loan to record circulation."
          action={
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                void openCreateLoanModal();
              }}
            >
              Issue Direct Loan
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 text-xs font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-3 pr-4">Borrower</th>
                  <th className="py-3 pr-4">Book</th>
                  <th className="py-3 pr-4">Borrowed</th>
                  <th className="py-3 pr-4">Due Date</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {transactions.map((tx) => {
                  const effective = getEffectiveStatus(tx);
                  const late = isReturnedLate(tx);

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
                          {tx.book?.type_name} | Stock {tx.book?.available_stock}/
                          {tx.book?.stock}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#49345F] tabular-nums">
                        {formatDate(tx.borrowing_date)}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#49345F] tabular-nums">
                        {formatDate(tx.due_date)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={effective} returnedLate={late} />
                      </td>
                      <td className="py-3.5 text-right">
                        {tx.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="primary"
                              size="sm"
                              icon={<Check className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setPendingAction({ type: 'approve', tx })
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={<X className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setPendingAction({ type: 'reject', tx })
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        ) : tx.status === 'borrowed' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<RotateCcw className="h-3.5 w-3.5" />}
                            onClick={() =>
                              setPendingAction({ type: 'return', tx })
                            }
                          >
                            Return
                          </Button>
                        ) : (
                          <span className="text-xs text-[#62427F] tabular-nums">
                            {tx.return_date
                              ? `Returned ${formatDate(tx.return_date)}`
                              : 'Closed'}
                          </span>
                        )}
                      </td>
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

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Issue Direct Borrowing"
        description="Directly check out an available volume to an active library member."
        disableClose={createForm.formState.isSubmitting}
      >
        {loadingOptions ? (
          <LoadingState label="Loading members and available books..." />
        ) : availableBooks.length === 0 ? (
          <EmptyState
            title="No books available to issue"
            description="Every copy in the catalog is currently borrowed out."
          />
        ) : (
          <form
            onSubmit={(e) => {
              void createForm.handleSubmit(onCreateDirectLoan)(e);
            }}
            noValidate
            className="space-y-4"
          >
            <SearchableSelectDropdown
              id="direct-borrow-member"
              label="Borrower Member *"
              value={watchedUserId ? String(watchedUserId) : ''}
              options={membersList.map((m) => ({
                value: String(m.id),
                label: m.full_name,
                subtitle: m.student_number
                  ? `${m.student_number} · ${m.email}`
                  : m.email,
                keywords: `${m.full_name} ${m.student_number ?? ''} ${m.email}`,
              }))}
              placeholder="Select a library member"
              searchPlaceholder="Search member by name, ID, or email..."
              emptyMessage="No matching active members found."
              error={createForm.formState.errors.userId?.message}
              onChange={(nextId) => {
                const numericId = Number(nextId);
                const member = membersList.find((m) => m.id === numericId);
                createForm.setValue('userId', numericId, {
                  shouldValidate: true,
                });
                createForm.setValue('borrowerName', member?.full_name ?? '', {
                  shouldValidate: true,
                });
                createForm.setValue('borrowerEmail', member?.email ?? '', {
                  shouldValidate: true,
                });
              }}
            />

            <div className="grid gap-3 rounded-lg border border-[#9884B7]/35 bg-[#F7EAF7]/65 p-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="direct-borrower-name"
                  className="block text-xs font-semibold text-[#303242]"
                >
                  Verified Borrower Name
                </label>
                <input
                  id="direct-borrower-name"
                  type="text"
                  readOnly
                  className="mt-1 min-h-10 w-full rounded-md border border-[#9884B7]/40 bg-[#FCF7FD] px-3 py-1.5 text-sm text-[#303242]"
                  {...createForm.register('borrowerName')}
                />
                {createForm.formState.errors.borrowerName ? (
                  <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                    {createForm.formState.errors.borrowerName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="direct-borrower-email"
                  className="block text-xs font-semibold text-[#303242]"
                >
                  Borrower Email
                </label>
                <input
                  id="direct-borrower-email"
                  type="email"
                  readOnly
                  className="mt-1 min-h-10 w-full rounded-md border border-[#9884B7]/40 bg-[#FCF7FD] px-3 py-1.5 text-sm text-[#303242]"
                  {...createForm.register('borrowerEmail')}
                />
                {createForm.formState.errors.borrowerEmail ? (
                  <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                    {createForm.formState.errors.borrowerEmail.message}
                  </p>
                ) : null}
              </div>

              {selectedMember?.student_number ? (
                <p className="text-xs text-[#595279] sm:col-span-2">
                  Student ID:{' '}
                  <span className="font-mono font-semibold text-[#303242]">
                    {selectedMember.student_number}
                  </span>
                </p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SelectDropdown
                id="direct-borrow-format"
                label="Filter by Book Format"
                value={bookFormatFilter}
                options={bookFormatOptions}
                onChange={(nextFormat) => {
                  setBookFormatFilter(nextFormat);
                  const nextMatches = availableBooks.filter((b) => {
                    if (nextFormat !== 'all' && b.type_name !== nextFormat) {
                      return false;
                    }
                    if (
                      bookYearFilter !== 'all' &&
                      String(b.release_year ?? '') !== bookYearFilter
                    ) {
                      return false;
                    }
                    return true;
                  });
                  const firstMatch = nextMatches[0];
                  if (
                    firstMatch &&
                    !nextMatches.some((b) => b.id === Number(watchedBookId))
                  ) {
                    createForm.setValue('bookId', firstMatch.id, {
                      shouldValidate: true,
                    });
                  }
                }}
              />

              <SelectDropdown
                id="direct-borrow-year"
                label="Filter by Publication Year"
                value={bookYearFilter}
                options={bookYearOptions}
                onChange={(nextYear) => {
                  setBookYearFilter(nextYear);
                  const nextMatches = availableBooks.filter((b) => {
                    if (
                      bookFormatFilter !== 'all' &&
                      b.type_name !== bookFormatFilter
                    ) {
                      return false;
                    }
                    if (
                      nextYear !== 'all' &&
                      String(b.release_year ?? '') !== nextYear
                    ) {
                      return false;
                    }
                    return true;
                  });
                  const firstMatch = nextMatches[0];
                  if (
                    firstMatch &&
                    !nextMatches.some((b) => b.id === Number(watchedBookId))
                  ) {
                    createForm.setValue('bookId', firstMatch.id, {
                      shouldValidate: true,
                    });
                  }
                }}
              />
            </div>

            <SearchableSelectDropdown
              id="direct-borrow-book"
              label="Available Book *"
              value={watchedBookId ? String(watchedBookId) : ''}
              options={filteredAvailableBooks.map((b) => ({
                value: String(b.id),
                label: b.title,
                subtitle: `${b.author} · ${b.type_name || 'Book'}${
                  b.release_year ? ` (${b.release_year})` : ''
                } · ${b.available_stock} available`,
                keywords: `${b.title} ${b.author} ${b.isbn ?? ''} ${
                  b.type_name ?? ''
                } ${b.release_year ?? ''}`,
              }))}
              placeholder="Select an available book"
              searchPlaceholder="Search by title, author, ISBN, or format..."
              emptyMessage="No available books match the selected format/year."
              error={createForm.formState.errors.bookId?.message}
              onChange={(nextBookId) => {
                createForm.setValue('bookId', Number(nextBookId), {
                  shouldValidate: true,
                });
                createForm.setValue('quantity', 1, { shouldValidate: true });
              }}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="direct-borrow-date"
                  className="block text-sm font-semibold text-[#303242]"
                >
                  Borrowing Date *
                </label>
                <input
                  id="direct-borrow-date"
                  type="date"
                  min={todayDate}
                  max={todayDate}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] px-3 py-2 text-sm text-[#303242]"
                  {...createForm.register('borrowingDate')}
                />
                {createForm.formState.errors.borrowingDate ? (
                  <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                    {createForm.formState.errors.borrowingDate.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="direct-borrow-due"
                  className="block text-sm font-semibold text-[#303242]"
                >
                  Return Due Date *
                </label>
                <input
                  id="direct-borrow-due"
                  type="date"
                  min={dynamicDueBounds.min}
                  max={dynamicDueBounds.max}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] px-3 py-2 text-sm text-[#303242]"
                  {...createForm.register('dueDate')}
                />
                {createForm.formState.errors.dueDate ? (
                  <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                    {createForm.formState.errors.dueDate.message}
                  </p>
                ) : null}
              </div>
            </div>

            <QuantitySelector
              id="direct-borrow-quantity"
              label="Loan Quantity *"
              value={Number(watchedQuantity) || 1}
              min={1}
              max={selectedBook ? Math.min(1, selectedBook.available_stock) : 1}
              disabled={!selectedBook || selectedBook.available_stock < 1}
              helperText={
                selectedBook
                  ? `1 copy per active loan (${selectedBook.available_stock} in stock)`
                  : 'Select a book to confirm stock'
              }
              error={createForm.formState.errors.quantity?.message}
              onChange={(nextQty) =>
                createForm.setValue('quantity', nextQty, {
                  shouldValidate: true,
                })
              }
            />

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={createForm.formState.isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={createForm.formState.isSubmitting}
              >
                Confirm Loan Issue
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        loading={actionBusy}
        variant={pendingAction?.type === 'reject' ? 'danger' : 'primary'}
        title={
          pendingAction?.type === 'approve'
            ? 'Verify & Issue Borrow Request'
            : pendingAction?.type === 'reject'
              ? 'Reject Borrow Request'
              : 'Record Book Return'
        }
        message={
          pendingAction?.type === 'approve'
            ? `Approve ${pendingAction.tx.user?.full_name ?? 'Member'}'s request for "${pendingAction.tx.book?.title ?? 'Book'}"? Available stock will decrement atomically.`
            : pendingAction?.type === 'reject'
              ? `Reject ${pendingAction?.tx.user?.full_name ?? 'Member'}'s borrow request for "${pendingAction?.tx.book?.title ?? 'Book'}"?`
              : `Confirm return of "${pendingAction?.tx.book?.title ?? 'Book'}" from ${pendingAction?.tx.user?.full_name ?? 'Member'}?`
        }
        confirmLabel={
          pendingAction?.type === 'approve'
            ? 'Approve Loan'
            : pendingAction?.type === 'reject'
              ? 'Reject'
              : 'Record Return'
        }
      />
    </div>
  );
}

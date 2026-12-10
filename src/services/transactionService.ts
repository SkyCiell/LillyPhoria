import { apiRequest } from '../lib/api';
import { getSupabaseClient, isSupabaseMode } from '../lib/supabase';
import type {
  AdminDashboardSummary,
  PaginatedResult,
  Transaction,
  TransactionFilters,
  TransactionWithRelations,
} from '../types/database';

const TX_SELECT = `
  id, user_id, book_id, borrowing_date, due_date, return_date, status, created_at, updated_at,
  user:profiles(id, full_name, email, student_number, role),
  book:books(id, isbn, title, author, cover_url, available_stock, stock, book_types(name))
`;

function mapSupabaseTx(row: Record<string, unknown>): TransactionWithRelations {
  const userObj = row.user as Record<string, unknown> | null;
  const bookObj = row.book as Record<string, unknown> | null;
  const bookTypeObj = bookObj?.book_types as { name?: string } | null;

  const status = String(row.status ?? 'pending') as Transaction['status'];
  const dueDate = row.due_date ? String(row.due_date) : null;
  const returnDate = row.return_date ? String(row.return_date) : null;
  const todayStr = new Date().toISOString().slice(0, 10);

  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    book_id: Number(row.book_id),
    borrowing_date: row.borrowing_date ? String(row.borrowing_date) : null,
    due_date: dueDate,
    return_date: returnDate,
    status,
    is_overdue: Boolean(status === 'borrowed' && dueDate && dueDate < todayStr),
    is_returned_late: Boolean(
      status === 'returned' && dueDate && returnDate && returnDate > dueDate
    ),
    created_at: String(row.created_at ?? ''),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
    user: userObj
      ? {
          id: Number(userObj.id),
          full_name: String(userObj.full_name ?? ''),
          email: String(userObj.email ?? ''),
          student_number: userObj.student_number
            ? String(userObj.student_number)
            : null,
          role: userObj.role === 'admin' ? 'admin' : 'student',
        }
      : null,
    book: bookObj
      ? {
          id: Number(bookObj.id),
          isbn: bookObj.isbn ? String(bookObj.isbn) : null,
          title: String(bookObj.title ?? ''),
          author: String(bookObj.author ?? ''),
          type_name: bookTypeObj?.name ? String(bookTypeObj.name) : '',
          cover_url: bookObj.cover_url ? String(bookObj.cover_url) : null,
          available_stock: Number(bookObj.available_stock ?? 0),
          stock: Number(bookObj.stock ?? 0),
        }
      : null,
  };
}

async function fetchSingleSupabaseTx(
  txId: number
): Promise<TransactionWithRelations> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('transactions')
    .select(TX_SELECT)
    .eq('id', txId)
    .single();
  if (error) throw new Error(error.message);
  return mapSupabaseTx(data as Record<string, unknown>);
}

function filterAndPaginateTxs(
  all: TransactionWithRelations[],
  filters: TransactionFilters
): PaginatedResult<TransactionWithRelations> {
  let items = [...all];
  const search = filters.search?.trim().toLowerCase();
  if (search) {
    items = items.filter(
      (tx) =>
        (tx.book?.title ?? '').toLowerCase().includes(search) ||
        (tx.user?.full_name ?? '').toLowerCase().includes(search) ||
        (tx.user?.student_number ?? '').toLowerCase().includes(search)
    );
  }
  if (filters.status && filters.status !== 'all') {
    items = items.filter((tx) => tx.status === filters.status);
  }
  if (filters.overdueOnly) {
    items = items.filter((tx) => Boolean(tx.is_overdue));
  }
  if (filters.sortBy === 'created_asc') {
    items.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else if (filters.sortBy === 'due_asc') {
    items.sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''));
  } else if (filters.sortBy === 'due_desc') {
    items.sort((a, b) => (b.due_date ?? '').localeCompare(a.due_date ?? ''));
  }

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, filters.pageSize ?? 10));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paged = items.slice((page - 1) * pageSize, page * pageSize);

  return { data: paged, total, page, pageSize, totalPages };
}

export async function requestBorrow(
  bookId: number,
  dueDate: string
): Promise<TransactionWithRelations> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('sp_request_borrow', {
      p_book_id: bookId,
      p_due_date: dueDate,
    });
    if (error) throw new Error(error.message);
    return fetchSingleSupabaseTx(Number((data as { id: number }).id));
  }

  const res = await apiRequest<{ data: TransactionWithRelations }>(
    '/api/transactions/request',
    {
      method: 'POST',
      body: JSON.stringify({ bookId, dueDate }),
    }
  );
  return res.data;
}

export async function cancelBorrowRequest(transactionId: number): Promise<void> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb
      .from('transactions')
      .delete()
      .eq('id', transactionId)
      .eq('status', 'pending');
    if (error) throw new Error(error.message);
    return;
  }

  await apiRequest<{ ok: boolean }>(
    `/api/transactions/${transactionId}/cancel`,
    {
      method: 'DELETE',
    }
  );
}

export async function approveBorrow(
  transactionId: number,
  dueDate?: string
): Promise<TransactionWithRelations> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.rpc('sp_approve_borrow', {
      p_tx_id: transactionId,
      p_due_date: dueDate ?? null,
    });
    if (error) throw new Error(error.message);
    return fetchSingleSupabaseTx(transactionId);
  }

  const res = await apiRequest<{ data: TransactionWithRelations }>(
    `/api/transactions/${transactionId}/approve`,
    {
      method: 'POST',
      body: JSON.stringify({ dueDate: dueDate ?? null }),
    }
  );
  return res.data;
}

export async function rejectBorrow(
  transactionId: number
): Promise<TransactionWithRelations> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb
      .from('transactions')
      .update({ status: 'rejected', updated_at: new Date().toISOString() })
      .eq('id', transactionId)
      .eq('status', 'pending');
    if (error) throw new Error(error.message);
    return fetchSingleSupabaseTx(transactionId);
  }

  const res = await apiRequest<{ data: TransactionWithRelations }>(
    `/api/transactions/${transactionId}/reject`,
    {
      method: 'POST',
    }
  );
  return res.data;
}

export async function adminCreateBorrowing(params: {
  userId: number;
  bookId: number;
  dueDate: string;
}): Promise<TransactionWithRelations> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('sp_admin_create_borrowing', {
      p_user_id: params.userId,
      p_book_id: params.bookId,
      p_due_date: params.dueDate,
    });
    if (error) throw new Error(error.message);
    return fetchSingleSupabaseTx(Number((data as { id: number }).id));
  }

  const res = await apiRequest<{ data: TransactionWithRelations }>(
    '/api/transactions/direct',
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return res.data;
}

export async function returnBook(
  transactionId: number
): Promise<TransactionWithRelations> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.rpc('sp_return_book', {
      p_tx_id: transactionId,
    });
    if (error) throw new Error(error.message);
    return fetchSingleSupabaseTx(transactionId);
  }

  const res = await apiRequest<{ data: TransactionWithRelations }>(
    `/api/transactions/${transactionId}/return`,
    {
      method: 'POST',
    }
  );
  return res.data;
}

export async function getUserActiveTransactionForBook(
  userId: number,
  bookId: number | string
): Promise<Transaction | null> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .eq('book_id', Number(bookId))
      .in('status', ['pending', 'borrowed'])
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? (data as Transaction) : null;
  }

  const res = await apiRequest<{ data: Transaction | null }>(
    `/api/transactions/my/book/${encodeURIComponent(String(bookId))}`
  );
  return res.data;
}

function buildTxParams(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters.overdueOnly) params.set('overdueOnly', 'true');
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  params.set('page', String(Math.max(1, filters.page ?? 1)));
  params.set('pageSize', String(Math.max(1, Math.min(50, filters.pageSize ?? 10))));
  return params.toString();
}

export async function getMyTransactions(
  userId: number,
  filters: TransactionFilters = {}
): Promise<PaginatedResult<TransactionWithRelations>> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('transactions')
      .select(TX_SELECT)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const mapped = (data ?? []).map((r) =>
      mapSupabaseTx(r as Record<string, unknown>)
    );
    return filterAndPaginateTxs(mapped, filters);
  }

  return apiRequest<PaginatedResult<TransactionWithRelations>>(
    `/api/transactions/my?${buildTxParams(filters)}`
  );
}

export async function getAllTransactions(
  filters: TransactionFilters = {}
): Promise<PaginatedResult<TransactionWithRelations>> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('transactions')
      .select(TX_SELECT)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const mapped = (data ?? []).map((r) =>
      mapSupabaseTx(r as Record<string, unknown>)
    );
    return filterAndPaginateTxs(mapped, filters);
  }

  return apiRequest<PaginatedResult<TransactionWithRelations>>(
    `/api/transactions?${buildTxParams(filters)}`
  );
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const [booksRes, membersRes, txRes] = await Promise.all([
      sb.from('books').select('id, stock, available_stock, book_types(name)'),
      sb.from('profiles').select('id').eq('role', 'student'),
      sb
        .from('transactions')
        .select(TX_SELECT)
        .order('created_at', { ascending: false }),
    ]);

    if (booksRes.error) throw new Error(booksRes.error.message);
    if (membersRes.error) throw new Error(membersRes.error.message);
    if (txRes.error) throw new Error(txRes.error.message);

    const books = booksRes.data ?? [];
    const txs = (txRes.data ?? []).map((r) =>
      mapSupabaseTx(r as Record<string, unknown>)
    );

    const totalBooks = books.length;
    const totalCopies = books.reduce((sum, b) => sum + Number(b.stock ?? 0), 0);
    const availableCopies = books.reduce(
      (sum, b) => sum + Number(b.available_stock ?? 0),
      0
    );

    const pendingTransactions = txs.filter((t) => t.status === 'pending');
    const overdueTransactions = txs.filter((t) => Boolean(t.is_overdue));
    const borrowedCount = txs.filter((t) => t.status === 'borrowed').length;
    const returnedCount = txs.filter((t) => t.status === 'returned').length;
    const lateReturnsCount = txs.filter((t) =>
      Boolean(t.is_returned_late)
    ).length;

    const categoryMap = new Map<
      string,
      { bookCount: number; totalCopies: number; availableCopies: number }
    >();
    for (const b of books) {
      const bt = (b.book_types as { name?: string } | null)?.name ?? 'Other';
      const prev = categoryMap.get(bt) ?? {
        bookCount: 0,
        totalCopies: 0,
        availableCopies: 0,
      };
      categoryMap.set(bt, {
        bookCount: prev.bookCount + 1,
        totalCopies: prev.totalCopies + Number(b.stock ?? 0),
        availableCopies:
          prev.availableCopies + Number(b.available_stock ?? 0),
      });
    }

    return {
      totalBooks,
      totalCopies,
      availableCopies,
      totalMembers: (membersRes.data ?? []).length,
      currentlyBorrowed: borrowedCount,
      overdueCount: overdueTransactions.length,
      pendingCount: pendingTransactions.length,
      returnedCount,
      lateReturnsCount,
      recentTransactions: txs.slice(0, 8),
      pendingTransactions: pendingTransactions.slice(0, 8),
      overdueTransactions: overdueTransactions.slice(0, 8),
      circulationTrend: [],
      categoryDistribution: Array.from(categoryMap.entries()).map(
        ([category, vals]) => ({
          category,
          bookCount: vals.bookCount,
          totalCopies: vals.totalCopies,
          availableCopies: vals.availableCopies,
        })
      ),
    };
  }

  return apiRequest<AdminDashboardSummary>('/api/transactions/admin/summary');
}

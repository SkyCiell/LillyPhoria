import { apiRequest } from '../lib/api';
import type {
  AdminDashboardSummary,
  PaginatedResult,
  Transaction,
  TransactionFilters,
  TransactionWithRelations,
} from '../types/database';

export async function requestBorrow(
  bookId: number,
  dueDate: string
): Promise<TransactionWithRelations> {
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
  const res = await apiRequest<{ data: TransactionWithRelations }>(
    `/api/transactions/${transactionId}/return`,
    {
      method: 'POST',
    }
  );
  return res.data;
}

export async function getUserActiveTransactionForBook(
  _userId: number,
  bookId: number | string
): Promise<Transaction | null> {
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
  _userId: number,
  filters: TransactionFilters = {}
): Promise<PaginatedResult<TransactionWithRelations>> {
  return apiRequest<PaginatedResult<TransactionWithRelations>>(
    `/api/transactions/my?${buildTxParams(filters)}`
  );
}

export async function getAllTransactions(
  filters: TransactionFilters = {}
): Promise<PaginatedResult<TransactionWithRelations>> {
  return apiRequest<PaginatedResult<TransactionWithRelations>>(
    `/api/transactions?${buildTxParams(filters)}`
  );
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  return apiRequest<AdminDashboardSummary>('/api/transactions/admin/summary');
}

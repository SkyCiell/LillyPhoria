import type { Transaction, TransactionDisplayStatus } from '../types/database';

function parseDateValue(dateInput: string): Date | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-').map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d);
    }
  }
  const parsed = new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Not recorded';
  const date = parseDateValue(dateString);
  if (!date) return 'Invalid date';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return 'Not recorded';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return formatDate(dateString);
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isTransactionOverdue(
  tx: Pick<Transaction, 'status' | 'due_date' | 'return_date' | 'is_overdue'>,
  now: Date = new Date()
): boolean {
  if (tx.status !== 'borrowed') return false;
  if (tx.is_overdue === true) return true;
  if (!tx.due_date) return false;
  const dueStr = tx.due_date.slice(0, 10);
  const todayStr = toDateInputValue(now);
  return dueStr < todayStr;
}

export function isReturnedLate(
  tx: Pick<Transaction, 'status' | 'due_date' | 'return_date' | 'is_returned_late'>
): boolean {
  if (tx.status !== 'returned') return false;
  if (tx.is_returned_late === true) return true;
  if (!tx.return_date || !tx.due_date) return false;
  return tx.return_date.slice(0, 10) > tx.due_date.slice(0, 10);
}

export function getEffectiveStatus(
  tx: Pick<Transaction, 'status' | 'due_date' | 'return_date' | 'is_overdue'>,
  now: Date = new Date()
): TransactionDisplayStatus {
  if (isTransactionOverdue(tx, now)) return 'overdue';
  return tx.status;
}

export function getDaysDeltaFromDue(
  dueDateStr: string | null | undefined,
  compareDate: Date = new Date()
): number {
  if (!dueDateStr) return 0;
  const due = parseDateValue(dueDateStr);
  if (!due) return 0;
  const today = new Date(
    compareDate.getFullYear(),
    compareDate.getMonth(),
    compareDate.getDate()
  );
  const diffMs = due.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getDefaultDueDateInput(daysAhead = 7): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return toDateInputValue(date);
}

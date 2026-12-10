import { describe, expect, it } from 'vitest';
import {
  getEffectiveStatus,
  isReturnedLate,
  isTransactionOverdue,
} from '../lib/date';

describe('Transaction date and status utilities', () => {
  const now = new Date(2026, 11, 10, 12, 0, 0);

  it('flags borrowed transactions past due date as overdue', () => {
    const pastDue = {
      status: 'borrowed' as const,
      due_date: '2026-12-08',
      return_date: null,
    };
    expect(isTransactionOverdue(pastDue, now)).toBe(true);
    expect(getEffectiveStatus(pastDue, now)).toBe('overdue');
  });

  it('keeps returned transactions as returned even if due date passed', () => {
    const returnedOnTime = {
      status: 'returned' as const,
      due_date: '2026-12-08',
      return_date: '2026-12-07',
    };
    expect(isTransactionOverdue(returnedOnTime, now)).toBe(false);
    expect(isReturnedLate(returnedOnTime)).toBe(false);
  });

  it('detects late returns accurately', () => {
    const returnedLate = {
      status: 'returned' as const,
      due_date: '2026-12-05',
      return_date: '2026-12-07',
    };
    expect(isReturnedLate(returnedLate)).toBe(true);
  });
});

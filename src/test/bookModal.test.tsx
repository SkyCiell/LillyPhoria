import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../contexts/ToastContext';
import { BookCatalogPage } from '../pages/student/BookCatalogPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { getDefaultDueDateInput } from '../lib/date';
import type { Book, Transaction } from '../types/database';

const mockUseAuth = vi.fn();
const mockListBooks = vi.fn();
const mockGetCatalogMetadata = vi.fn();
const mockGetBookById = vi.fn();
const mockGetMyTransactions = vi.fn();
const mockGetUserActiveTransactionForBook = vi.fn();
const mockRequestBorrow = vi.fn();
const mockCancelBorrowRequest = vi.fn();
const mockReturnBook = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/bookService', () => ({
  listBooks: (...args: unknown[]) => mockListBooks(...args),
  getCatalogMetadata: () => mockGetCatalogMetadata(),
  getBookById: (...args: unknown[]) => mockGetBookById(...args),
}));

vi.mock('../services/transactionService', () => ({
  getMyTransactions: (...args: unknown[]) => mockGetMyTransactions(...args),
  getUserActiveTransactionForBook: (...args: unknown[]) =>
    mockGetUserActiveTransactionForBook(...args),
  requestBorrow: (...args: unknown[]) => mockRequestBorrow(...args),
  cancelBorrowRequest: (...args: unknown[]) => mockCancelBorrowRequest(...args),
  returnBook: (...args: unknown[]) => mockReturnBook(...args),
}));

const sampleBook: Book = {
  id: 101,
  series_id: 1,
  series_title: 'Vespera Chronicles',
  type_id: 1,
  type_name: 'Light Novel',
  volume_number: 1,
  title: 'Wisteria Nocturne',
  author: 'Aoi Tachibana',
  illustrator: 'Rei Minase',
  publisher: 'Astral Press',
  release_year: 2025,
  synopsis: 'An archivist uncovers a silver-inked ledger beneath the cathedral conservatory.',
  cover_url: null,
  isbn: '978-4-04-000101-1',
  age_rating: 'Teen',
  stock: 4,
  available_stock: 3,
  genre_ids: [1, 2],
  genres: ['Fantasy', 'Mystery'],
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const outOfStockBook: Book = {
  ...sampleBook,
  id: 102,
  title: 'Ashen Grimoire',
  available_stock: 0,
  stock: 2,
};

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );
}

describe('InteractiveBookModal 3D book interaction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.style.overflow = '';

    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1280,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 800,
    });

    mockUseAuth.mockReturnValue({
      isConfigured: true,
      setupMessage: null,
      loading: false,
      profile: {
        id: 2,
        full_name: 'Nadia Kusuma',
        email: 'nadia@lillyphoria.sch.id',
        student_number: 'STD-2026-001',
        role: 'student',
        is_active: true,
        created_at: '2026-12-01T00:00:00Z',
      },
      role: 'student',
    });

    mockGetCatalogMetadata.mockResolvedValue({
      types: [{ id: 1, name: 'Light Novel', description: null }],
      genres: [
        { id: 1, name: 'Fantasy' },
        { id: 2, name: 'Mystery' },
      ],
      series: [],
    });

    mockListBooks.mockResolvedValue({
      data: [sampleBook, outOfStockBook],
      total: 2,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    });

    mockGetMyTransactions.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });
    mockGetBookById.mockResolvedValue(sampleBook);
    mockGetUserActiveTransactionForBook.mockResolvedValue(null);
  });

  it('opens 3D book modal from BookCatalogPage card and reverses cleanly on close button and Escape', async () => {
    renderWithProviders(<BookCatalogPage />);

    const openTrigger = await screen.findByRole('button', {
      name: 'Open Wisteria Nocturne',
    });
    fireEvent.click(openTrigger);

    const dialog = await screen.findByRole('dialog', {
      name: 'Wisteria Nocturne',
    });
    expect(dialog).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    expect(within(dialog).getByText('by Aoi Tachibana')).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'An archivist uncovers a silver-inked ledger beneath the cathedral conservatory.'
      )
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Fantasy')).toBeInTheDocument();
    expect(within(dialog).getByText('Mystery')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Request to Borrow' })
    ).toBeInTheDocument();

    // Flip to Page 2 (Synopsis) via Next button and Page 3 (Edition) via tab
    expect(within(dialog).getByText('Page 1 of 3')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Next/i }));
    expect(within(dialog).getByText('Page 2 of 3')).toBeInTheDocument();
    expect(within(dialog).getByText('Series')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('tab', { name: /Edition/i }));
    expect(within(dialog).getByText('Page 3 of 3')).toBeInTheDocument();
    expect(within(dialog).getByText('Edition Details')).toBeInTheDocument();
    expect(within(dialog).getAllByText('Astral Press')).toHaveLength(2);

    fireEvent.click(within(dialog).getByRole('tab', { name: /Overview/i }));
    expect(within(dialog).getByText('Page 1 of 3')).toBeInTheDocument();

    // Close via close button and verify modal exits & restores scroll/focus
    fireEvent.click(screen.getByRole('button', { name: 'Close book' }));
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      },
      { timeout: 2500 }
    );
    expect(document.body.style.overflow).toBe('');

    // Reopen via "Open Book & Borrow" button and dismiss with Escape key
    const borrowActionButtons = screen.getAllByRole('button', {
      name: 'Open Book & Borrow',
    });
    const firstBorrowButton = borrowActionButtons[0];
    expect(firstBorrowButton).toBeDefined();
    if (firstBorrowButton) {
      fireEvent.click(firstBorrowButton);
    }
    expect(
      await screen.findByRole('dialog', { name: 'Wisteria Nocturne' })
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });

  it('submits borrow request directly from the open book page and switches to pending status', async () => {
    const dueDate = getDefaultDueDateInput(7);
    const pendingTx: Transaction = {
      id: 77,
      user_id: 2,
      book_id: 101,
      borrowing_date: null,
      due_date: dueDate,
      return_date: null,
      status: 'pending',
      created_at: '2026-12-10T00:00:00Z',
    };

    mockRequestBorrow.mockResolvedValue(pendingTx);
    mockGetUserActiveTransactionForBook
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(pendingTx);

    renderWithProviders(<BookCatalogPage />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Open Wisteria Nocturne' })
    );

    const submitBtn = await screen.findByRole('button', {
      name: 'Request to Borrow',
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockRequestBorrow).toHaveBeenCalledWith(101, dueDate);
    });

    expect(await screen.findByText('Pending Review')).toBeInTheDocument();

    // Test cancelling pending request via ConfirmDialog
    fireEvent.click(
      screen.getByRole('button', { name: 'Cancel Pending Request' })
    );
    expect(
      await screen.findByText('Withdraw Borrow Request')
    ).toBeInTheDocument();

    mockCancelBorrowRequest.mockResolvedValue(undefined);
    mockGetUserActiveTransactionForBook.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel Request' }));

    await waitFor(() => {
      expect(mockCancelBorrowRequest).toHaveBeenCalledWith(77);
    });
  });

  it('handles borrowed return flow and out-of-stock state inside InteractiveBookModal', async () => {
    const borrowedTx: Transaction = {
      id: 88,
      user_id: 2,
      book_id: 101,
      borrowing_date: '2026-12-08',
      due_date: '2026-12-20',
      return_date: null,
      status: 'borrowed',
      created_at: '2026-12-08T00:00:00Z',
    };

    mockGetBookById.mockImplementation((id: number) =>
      Promise.resolve(id === 102 ? outOfStockBook : sampleBook)
    );
    mockGetUserActiveTransactionForBook.mockImplementation(
      (_userId: number, bookId: number) =>
        Promise.resolve(bookId === 101 ? borrowedTx : null)
    );
    mockReturnBook.mockResolvedValue(undefined);

    renderWithProviders(<StudentDashboardPage />);

    // Open borrowed book from StudentDashboardPage shelf grid
    const wisteriaButtons = await screen.findAllByRole('button', {
      name: /Wisteria Nocturne/i,
    });
    const shelfWisteria = wisteriaButtons[wisteriaButtons.length - 1];
    expect(shelfWisteria).toBeDefined();
    if (shelfWisteria) {
      fireEvent.click(shelfWisteria);
    }

    expect(await screen.findByText('Borrowed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Return Book Now' }));
    expect(await screen.findByText('Confirm Book Return')).toBeInTheDocument();

    mockGetUserActiveTransactionForBook.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Return' }));

    await waitFor(() => {
      expect(mockReturnBook).toHaveBeenCalledWith(88);
    });

    // Close and open out-of-stock book
    fireEvent.click(screen.getByRole('button', { name: 'Close book' }));
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      },
      { timeout: 2500 }
    );

    const ashenButtons = screen.getAllByRole('button', {
      name: /Ashen Grimoire/i,
    });
    const shelfAshen = ashenButtons[ashenButtons.length - 1];
    expect(shelfAshen).toBeDefined();
    if (shelfAshen) {
      fireEvent.click(shelfAshen);
    }
    expect(
      await screen.findByText('Currently Out of Stock')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Request to Borrow' })
    ).not.toBeInTheDocument();
  });
});

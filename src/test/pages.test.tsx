import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../contexts/ToastContext';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { ReturnManagementPage } from '../pages/admin/ReturnManagementPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { MyBorrowingsPage } from '../pages/student/MyBorrowingsPage';
import { BorrowingHistoryPage } from '../pages/student/BorrowingHistoryPage';

const mockSignIn = vi.fn();
const mockRegister = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockGetAdminSummary = vi.fn();
const mockGetAllTransactions = vi.fn();
const mockGetMyTransactions = vi.fn();
const mockReturnBook = vi.fn();
const mockListBooks = vi.fn();

vi.mock('../services/transactionService', () => ({
  getAdminDashboardSummary: () => mockGetAdminSummary(),
  getAllTransactions: (...args: unknown[]) => mockGetAllTransactions(...args),
  getMyTransactions: (...args: unknown[]) => mockGetMyTransactions(...args),
  returnBook: (...args: unknown[]) => mockReturnBook(...args),
  cancelBorrowRequest: vi.fn(),
  approveBorrow: vi.fn(),
  rejectBorrow: vi.fn(),
}));

vi.mock('../services/bookService', () => ({
  listBooks: (...args: unknown[]) => mockListBooks(...args),
  getCatalogMetadata: vi.fn().mockResolvedValue({
    types: [{ id: 1, name: 'Light Novel', description: null }],
    genres: [{ id: 1, name: 'Fantasy' }],
    series: [],
  }),
  sanitizePostgrestFilter: (s: string) => s,
}));

function renderWithProviders(ui: React.ReactNode, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );
}

describe('Page interactions and UI states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
      signIn: mockSignIn,
      register: mockRegister,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
      updateProfile: vi.fn(),
      authError: null,
    });
  });

  it('shows MySQL setup guidance when backend health fails on LoginPage', () => {
    mockUseAuth.mockReturnValue({
      isConfigured: false,
      setupMessage: 'Run npm run db:setup',
      loading: false,
      profile: null,
      role: null,
      signIn: mockSignIn,
    });

    renderWithProviders(<LoginPage />);
    expect(screen.getByText('Connect Your MySQL Database')).toBeInTheDocument();
    expect(screen.getByText(/Run npm run db:setup/i)).toBeInTheDocument();
  });

  it('validates LoginPage fields, toggles password visibility, and signs in', async () => {
    mockSignIn.mockResolvedValue({
      id: 1,
      full_name: 'Elena Vance',
      email: 'admin@lillyphoria.sch.id',
      student_number: 'LIB-001',
      role: 'admin',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<div>Admin Destination</div>} />
      </Routes>,
      ['/login']
    );

    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    fireEvent.click(screen.getByLabelText('Show password'));
    expect(passwordInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /Sign In to Library/i }));
    await waitFor(() => {
      expect(screen.getByText('Email address is required.')).toBeInTheDocument();
      expect(screen.getByText('Password is required.')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'admin@lillyphoria.sch.id' },
    });
    fireEvent.change(passwordInput, {
      target: { value: 'Admin123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Library/i }));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith(
        'admin@lillyphoria.sch.id',
        'Admin123!'
      );
      expect(screen.getByText('Admin Destination')).toBeInTheDocument();
    });
  });

  it('validates RegisterPage passwords and redirects student upon registration', async () => {
    mockRegister.mockResolvedValue({
      id: 5,
      full_name: 'Clara Wijaya',
      email: 'clara@lillyphoria.sch.id',
      student_number: 'STD-2026-009',
      role: 'student',
      is_active: true,
      created_at: '2026-12-10T00:00:00Z',
    });

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/student" element={<div>Student Destination</div>} />
      </Routes>,
      ['/register']
    );

    fireEvent.change(screen.getByLabelText('Full Name'), {
      target: { value: 'Clara Wijaya' },
    });
    fireEvent.change(screen.getByLabelText('Student Number (Optional)'), {
      target: { value: 'STD-2026-009' },
    });
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'clara@lillyphoria.sch.id' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Student123!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Mismatch123!' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Register Student Account/i })
    );

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Student123!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Register Student Account/i })
    );

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        fullName: 'Clara Wijaya',
        studentNumber: 'STD-2026-009',
        email: 'clara@lillyphoria.sch.id',
        password: 'Student123!',
      });
      expect(screen.getByText('Student Destination')).toBeInTheDocument();
    });
  });

  it('renders StudentDashboardPage with overdue warning and available books', async () => {
    mockGetMyTransactions.mockResolvedValue({
      data: [
        {
          id: 1,
          user_id: 2,
          book_id: 1,
          borrowing_date: '2026-12-01',
          due_date: '2026-12-05',
          return_date: null,
          status: 'borrowed',
          is_overdue: true,
          created_at: '2026-12-01T00:00:00Z',
          user: null,
          book: {
            id: 1,
            isbn: '9784907064433',
            title: 'Violet Evergarden Vol. 1',
            author: 'Kana Akatsuki',
            type_name: 'Light Novel',
            cover_url: '/covers/cover-literature.svg',
            available_stock: 4,
            stock: 5,
          },
        },
      ],
      total: 1,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });
    mockListBooks.mockResolvedValue({
      data: [
        {
          id: 3,
          series_id: 2,
          series_title: 'Frieren',
          type_id: 3,
          type_name: 'Manga',
          volume_number: 1,
          title: 'Frieren: Beyond Journeys End Vol. 1',
          author: 'Kanehito Yamada',
          illustrator: 'Tsukasa Abe',
          publisher: 'Shogakukan',
          release_year: 2020,
          synopsis: 'Elven mage journey.',
          cover_url: '/covers/cover-gothic.svg',
          isbn: '9781974725762',
          age_rating: '13+',
          stock: 4,
          available_stock: 3,
          genres: ['Adventure', 'Fantasy'],
          genre_ids: [2, 3],
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 4,
      totalPages: 1,
    });

    renderWithProviders(<StudentDashboardPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Welcome back, Nadia Kusuma/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/You have 1 overdue book past due date/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Violet Evergarden Vol. 1')).toBeInTheDocument();
      expect(
        screen.getAllByText('Frieren: Beyond Journeys End Vol. 1').length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders AdminDashboardPage metrics and ReturnManagementPage tab switching', async () => {
    mockGetAdminSummary.mockResolvedValue({
      totalBooks: 10,
      totalCopies: 39,
      availableCopies: 35,
      totalMembers: 3,
      currentlyBorrowed: 4,
      overdueCount: 1,
      pendingCount: 2,
      returnedCount: 3,
      lateReturnsCount: 1,
      recentTransactions: [],
      pendingTransactions: [],
      overdueTransactions: [],
      circulationTrend: [
        { date: '2026-12-10', label: '10 Dec', borrowed: 2, returned: 1 },
      ],
      categoryDistribution: [
        {
          category: 'Light Novel',
          bookCount: 3,
          totalCopies: 12,
          availableCopies: 11,
        },
      ],
    });

    renderWithProviders(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Library Overview')).toBeInTheDocument();
      expect(screen.getByText('35 of 39 copies on shelf')).toBeInTheDocument();
      expect(
        screen.getByText('Books Borrowed vs. Returned Per Day (Last 14 Days)')
      ).toBeInTheDocument();
    });

    mockGetAllTransactions.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });

    renderWithProviders(<ReturnManagementPage />);

    await waitFor(() => {
      expect(
        screen.getByText('No active loans awaiting return')
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Completed Returns' }));
    await waitFor(() => {
      expect(
        screen.getByText('No completed returns found')
      ).toBeInTheDocument();
    });
  });

  it('renders MyBorrowingsPage bookshelf and BorrowingHistoryPage archive', async () => {
    mockGetMyTransactions.mockResolvedValue({
      data: [
        {
          id: 11,
          user_id: 2,
          book_id: 1,
          borrowing_date: '2026-12-01',
          due_date: '2026-12-18',
          return_date: null,
          status: 'borrowed',
          is_overdue: false,
          created_at: '2026-12-01T00:00:00Z',
          user: null,
          book: {
            id: 1,
            isbn: '9784907064433',
            title: 'Violet Evergarden Vol. 1',
            author: 'Kana Akatsuki',
            type_name: 'Light Novel',
            cover_url: '/covers/violet-evergarden-vol-1.jpg',
            available_stock: 4,
            stock: 5,
          },
        },
      ],
      total: 1,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });

    renderWithProviders(<MyBorrowingsPage />);

    await waitFor(() => {
      expect(screen.getByText('My Borrowings')).toBeInTheDocument();
      expect(
        screen.getAllByText('Violet Evergarden Vol. 1').length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getByRole('button', { name: 'Return Book' })
      ).toBeInTheDocument();
    });

    mockGetMyTransactions.mockResolvedValue({
      data: [
        {
          id: 22,
          user_id: 2,
          book_id: 3,
          borrowing_date: '2026-11-04',
          due_date: '2026-11-11',
          return_date: '2026-11-10',
          status: 'returned',
          is_overdue: false,
          is_returned_late: false,
          created_at: '2026-11-04T00:00:00Z',
          user: null,
          book: {
            id: 3,
            isbn: '9781974725762',
            title: 'Frieren: Beyond Journeys End Vol. 1',
            author: 'Kanehito Yamada',
            type_name: 'Manga',
            cover_url: '/covers/frieren-vol-1.jpg',
            available_stock: 4,
            stock: 5,
          },
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });

    renderWithProviders(<BorrowingHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Borrowing History')).toBeInTheDocument();
      expect(screen.getByText('November 2026')).toBeInTheDocument();
      expect(screen.getByText('Archive Record')).toBeInTheDocument();
      expect(
        screen.getAllByText('Frieren: Beyond Journeys End Vol. 1').length
      ).toBeGreaterThanOrEqual(1);
    });
  });
});

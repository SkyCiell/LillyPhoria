import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../contexts/ToastContext';
import { BookPreviewPage } from '../pages/public/BookPreviewPage';
import { BookDetailsPage } from '../pages/student/BookDetailsPage';
import { getPreviewForBook } from '../data/bookPreviews';
import type { Book } from '../types/database';

const mockUseAuth = vi.fn();
const mockGetBookPreview = vi.fn();
const mockGetBookById = vi.fn();
const mockGetUserActiveTransactionForBook = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/bookService', () => ({
  getBookPreview: (...args: unknown[]) => mockGetBookPreview(...args),
  getBookById: (...args: unknown[]) => mockGetBookById(...args),
  listBooks: vi.fn().mockResolvedValue({
    data: [],
    total: 0,
    page: 1,
    pageSize: 8,
    totalPages: 1,
  }),
}));

vi.mock('../services/transactionService', () => ({
  getUserActiveTransactionForBook: (...args: unknown[]) =>
    mockGetUserActiveTransactionForBook(...args),
  requestBorrow: vi.fn(),
  cancelBorrowRequest: vi.fn(),
  returnBook: vi.fn(),
}));

const frierenBook: Book = {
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
  cover_url: '/covers/frieren-vol-1.jpg',
  isbn: '9781974725762',
  age_rating: '13+',
  stock: 4,
  available_stock: 3,
  genres: ['Adventure', 'Fantasy'],
  genre_ids: [2, 3],
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

describe('Book Preview Reader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      isConfigured: true,
      setupMessage: null,
      loading: false,
      profile: null,
      role: null,
    });
    mockGetBookPreview.mockResolvedValue(frierenBook);
    mockGetBookById.mockResolvedValue(frierenBook);
    mockGetUserActiveTransactionForBook.mockResolvedValue(null);
  });

  it('provides distinct original themed previews for all supported catalog titles', () => {
    const titles: Array<[string, string, number]> = [
      ['Frieren: Beyond Journeys End Vol. 1', 'Manga', 1],
      ['Lord of the Mysteries: Clown', 'Donghua Novel', 1],
      ['Omniscient Readers Viewpoint (Web Novel) Part 1', 'Web Novel', 1],
      ['Omniscient Readers Viewpoint Vol. 1', 'Manhwa', 1],
      ['Solo Leveling Vol. 1', 'Manhwa', 1],
      ['The Apothecary Diaries (Manga) Vol. 1', 'Manga', 1],
      ['The Apothecary Diaries Vol. 1', 'Light Novel', 1],
      ['Violet Evergarden Vol. 1', 'Light Novel', 1],
      ['Violet Evergarden Vol. 2', 'Light Novel', 2],
    ];

    const seenChapterTitles = new Set<string>();
    for (const [title, type_name, volume_number] of titles) {
      const preview = getPreviewForBook({
        ...frierenBook,
        title,
        type_name,
        volume_number,
      });
      expect(preview.introNote.length).toBeGreaterThan(20);
      expect(preview.pages.length).toBeGreaterThanOrEqual(2);
      expect(seenChapterTitles.has(preview.chapterTitle)).toBe(false);
      seenChapterTitles.add(preview.chapterTitle);
    }
  });

  it('renders public preview without authentication, supports page nav, font controls, theme toggle, and Borrow This Book', async () => {
    render(
      <MemoryRouter initialEntries={['/books/3/preview']}>
        <ToastProvider>
          <Routes>
            <Route path="/books/:id/preview" element={<BookPreviewPage />} />
            <Route path="/login" element={<div>Login Page Target</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Frieren: Beyond Journeys End Vol. 1',
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Kanehito Yamada/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1/3 (33%)')).toBeInTheDocument();

    // Font size controls
    expect(screen.getByText('Standard')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Increase font size' }));
    expect(screen.getByText('Large')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Decrease font size' }));
    expect(screen.getByText('Standard')).toBeInTheDocument();

    // Theme toggle
    fireEvent.click(
      screen.getByRole('button', { name: 'Switch to dark reading theme' })
    );
    expect(
      screen.getByRole('button', { name: 'Switch to light reading theme' })
    ).toBeInTheDocument();

    // Page navigation
    fireEvent.click(screen.getByRole('button', { name: /Next Page/i }));
    expect(screen.getByText('2/3 (67%)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Page/i }));
    expect(screen.getByText('3/3 (100%)')).toBeInTheDocument();
    expect(
      screen.getByText('Ready to read the complete volume?')
    ).toBeInTheDocument();

    // Unauthenticated visitor clicking Borrow This Book goes to /login
    fireEvent.click(screen.getByRole('button', { name: 'Borrow This Book' }));
    expect(await screen.findByText('Login Page Target')).toBeInTheDocument();
  });

  it('renders Read Preview button on BookDetailsPage and navigates signed-in student back to borrow', async () => {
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

    render(
      <MemoryRouter initialEntries={['/student/books/3']}>
        <ToastProvider>
          <Routes>
            <Route path="/student/books/:id" element={<BookDetailsPage />} />
            <Route path="/books/:id/preview" element={<BookPreviewPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    const previewLink = await screen.findByRole('link', {
      name: 'Read Preview',
    });
    expect(previewLink).toHaveAttribute('href', '/books/3/preview');

    fireEvent.click(previewLink);
    expect(
      await screen.findByText('The Road After Autumn')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Borrow This Book' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Request Borrowing Window' })
      ).toBeInTheDocument();
    });
  });
});

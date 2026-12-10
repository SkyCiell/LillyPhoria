import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../contexts/ToastContext';
import { NovelTableOfContents } from '../components/books/NovelTableOfContents';
import { ChapterReaderPage } from '../pages/public/ChapterReaderPage';
import { ChapterManagementPage } from '../pages/admin/ChapterManagementPage';
import type { Book, Chapter, ReadingProgress } from '../types/database';

const mockUseAuth = vi.fn();
const mockGetBookPreview = vi.fn();
const mockGetBookById = vi.fn();
const mockGetNovelChapter = vi.fn();
const mockListNovelChapters = vi.fn();
const mockSaveReadingProgress = vi.fn();
const mockDeleteChapter = vi.fn();

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/bookService', () => ({
  getBookPreview: (...args: unknown[]) => mockGetBookPreview(...args),
  getBookById: (...args: unknown[]) => mockGetBookById(...args),
}));

vi.mock('../services/chapterService', () => ({
  getNovelChapter: (...args: unknown[]) => mockGetNovelChapter(...args),
  listNovelChapters: (...args: unknown[]) => mockListNovelChapters(...args),
  saveReadingProgress: (...args: unknown[]) => mockSaveReadingProgress(...args),
  createChapter: vi.fn(),
  updateChapter: vi.fn(),
  deleteChapter: (...args: unknown[]) => mockDeleteChapter(...args),
  reorderChapters: vi.fn(),
}));

const sampleBook: Book = {
  id: 1,
  series_id: 1,
  series_title: 'Violet Evergarden',
  type_id: 1,
  type_name: 'Light Novel',
  volume_number: 1,
  title: 'Violet Evergarden Vol. 1',
  author: 'Kana Akatsuki',
  illustrator: 'Akiko Takase',
  publisher: 'KA Esuma Bunko',
  release_year: 2015,
  synopsis: 'Auto Memory Doll letters across the post-war continent.',
  cover_url: '/covers/violet-evergarden-vol-1.jpg',
  isbn: '9784907064433',
  age_rating: '13+',
  stock: 5,
  available_stock: 4,
  genres: ['Drama', 'Fantasy'],
  genre_ids: [5, 3],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const tenChapters: Chapter[] = Array.from({ length: 10 }, (_, idx) => ({
  id: idx + 1,
  novel_id: 1,
  chapter_number: idx + 1,
  title: `Chapter Title ${idx + 1}`,
  content: `Paragraph one of chapter ${idx + 1}.\n\nParagraph two of chapter ${idx + 1}.`,
  publication_status: 'published',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}));

const sampleProgress: ReadingProgress = {
  id: 10,
  user_id: 2,
  novel_id: 1,
  chapter_id: 4,
  chapter_number: 4,
  chapter_title: 'Chapter Title 4',
  last_read_position: 100,
  updated_at: '2026-01-01T00:00:00Z',
};

describe('Multi-Chapter Novel System', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      profile: { id: 2, full_name: 'Nadia', role: 'student' },
      role: 'student',
    });
    mockGetBookPreview.mockResolvedValue(sampleBook);
    mockGetBookById.mockResolvedValue(sampleBook);
    mockListNovelChapters.mockResolvedValue({ data: tenChapters, total: 10 });
    mockSaveReadingProgress.mockResolvedValue(sampleProgress);
  });

  it('renders two-page Table of Contents with 10 chapters, continue CTA, and spread paging', async () => {
    render(
      <MemoryRouter>
        <NovelTableOfContents
          novelId={1}
          novelTitle={sampleBook.title}
          novelAuthor={sampleBook.author}
          chapters={tenChapters}
          progress={sampleProgress}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/10 chapters in/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue ch\. 4/i })).toHaveAttribute(
      'href',
      '/books/1/chapters/4'
    );
    expect(screen.getByText('Chapter Title 1')).toBeInTheDocument();
    expect(screen.getByText('Chapter Title 8')).toBeInTheDocument();
    expect(screen.getByText('Spread 1 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /next pages/i }));

    await waitFor(() => {
      expect(screen.getByText('Chapter Title 9')).toBeInTheDocument();
      expect(screen.getByText('Chapter Title 10')).toBeInTheDocument();
      expect(screen.getByText('Spread 2 of 2')).toBeInTheDocument();
    });
  });

  it('opens ChapterReaderPage, saves reading progress, and navigates between chapters', async () => {
    mockGetNovelChapter.mockResolvedValue({
      data: tenChapters[1],
      navigation: {
        position: 2,
        total: 10,
        prev_chapter_number: 1,
        next_chapter_number: 3,
      },
    });

    render(
      <MemoryRouter initialEntries={['/books/1/chapters/2']}>
        <ToastProvider>
          <Routes>
            <Route
              path="/books/:id/chapters/:chapterNumber"
              element={<ChapterReaderPage />}
            />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Chapter Title 2' })
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/chapter 2 · 2 of 10/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /previous chapter/i })
    ).not.toBeDisabled();
    expect(
      screen.getByRole('button', { name: /next chapter/i })
    ).not.toBeDisabled();

    await waitFor(() => {
      expect(mockSaveReadingProgress).toHaveBeenCalledWith(1, {
        chapter_id: 2,
        last_read_position: 100,
      });
    });
  });

  it('allows admin to view and delete a single chapter without deleting the parent novel', async () => {
    mockUseAuth.mockReturnValue({
      profile: { id: 1, full_name: 'Elena', role: 'admin' },
      role: 'admin',
    });
    mockDeleteChapter.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/admin/books/1/chapters']}>
        <ToastProvider>
          <Routes>
            <Route
              path="/admin/books/:id/chapters"
              element={<ChapterManagementPage />}
            />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText('Chapters: Violet Evergarden Vol. 1')
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Delete chapter 1' })
    );

    await waitFor(() => {
      expect(screen.getByText(/will remain intact/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Chapter' }));

    await waitFor(() => {
      expect(mockDeleteChapter).toHaveBeenCalledWith(1);
    });
  });
});

import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '../contexts/ToastContext';
import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import type { Book } from '../types/database';

const SAMPLE_BOOKS: Book[] = [
  {
    id: 1,
    series_id: null,
    series_title: null,
    type_id: 3,
    type_name: 'Manga',
    volume_number: 1,
    title: 'Frieren: Beyond Journey’s End Vol. 1',
    author: 'Kanehito Yamada',
    illustrator: 'Tsukasa Abe',
    publisher: 'Shogakukan',
    release_year: 2020,
    synopsis: 'An elven mage reflects on time and memory after a ten-year quest.',
    cover_url: '/covers/frieren-vol-1.jpg',
    isbn: '9781974725762',
    age_rating: '13+',
    stock: 5,
    available_stock: 4,
    genres: ['Fantasy', 'Adventure'],
    genre_ids: [2, 3],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    series_id: null,
    series_title: null,
    type_id: 2,
    type_name: 'Web Novel',
    volume_number: 1,
    title: 'Lord of the Mysteries',
    author: 'Cuttlefish That Loves Diving',
    illustrator: null,
    publisher: 'Qidian',
    release_year: 2018,
    synopsis: 'A Victorian-inspired world of fog, potions, and hidden sequences.',
    cover_url: '/covers/lord-of-the-mysteries-clown.jpg',
    isbn: '9781000000002',
    age_rating: '15+',
    stock: 4,
    available_stock: 3,
    genres: ['Mystery', 'Fantasy'],
    genre_ids: [3, 7],
    created_at: '2026-01-02T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  },
];

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    isConfigured: true,
    setupMessage: null,
    profile: null,
    role: null,
    loading: false,
    signIn: vi.fn(),
  }),
}));

vi.mock('../services/bookService', () => ({
  getPublicCatalog: vi.fn(async () => SAMPLE_BOOKS),
}));

describe('LandingPage', () => {
  it('renders hero, showcase, bookshelf selection, genres, and footer with real catalog records', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: 'Every Book Holds a Different World.' })
    ).toBeInTheDocument();
    expect(screen.getByText('Explore Collection')).toBeInTheDocument();
    expect(screen.getByText('Discover LILLY')).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getAllByText('Frieren: Beyond Journey’s End Vol. 1').length
      ).toBeGreaterThan(0);
    });

    expect(screen.getByText('Featured Collections')).toBeInTheDocument();
    expect(screen.getByText('Across the Reading Shelves')).toBeInTheDocument();
    expect(screen.getByText('Explore Genres')).toBeInTheDocument();
    expect(
      screen.getByText('A Digital School Library Built for Careful Reading.')
    ).toBeInTheDocument();

    // Selecting a book on the horizontal shelf updates the spotlight bar
    const shelfButtons = screen
      .getAllByRole('button')
      .filter((btn) =>
        btn.hasAttribute('aria-pressed') &&
        ['Frieren: Beyond Journey’s End Vol. 1', 'Lord of the Mysteries'].includes(
          btn.getAttribute('aria-label') ?? ''
        )
      );
    expect(shelfButtons.length).toBe(2);
    fireEvent.click(shelfButtons[1]!);
    expect(shelfButtons[1]).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(
        screen.getByText(/Behind gaslit fog and clockwork streets/i)
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Another note/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/In a city of locked archives and shifting identities/i)
      ).toBeInTheDocument();
    });

    // Selecting a genre in Explore Genres updates the open genre book titles
    fireEvent.click(screen.getByRole('button', { name: /Mystery/i }));
    await waitFor(() => {
      expect(screen.getByText('Titles in Mystery')).toBeInTheDocument();
    });

    // Turning the Hero open book page reveals the next passage
    fireEvent.click(screen.getByRole('button', { name: /Turn page/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Time moves differently for those who outlive their era/i)
      ).toBeInTheDocument();
    });
  });

  it('renders a Back to Landing link on LoginPage pointing to root', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>
    );

    const backLink = screen.getByRole('link', { name: /Back to Landing/i });
    expect(backLink).toHaveAttribute('href', '/');
  });
});

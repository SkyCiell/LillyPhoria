import { apiRequest } from '../lib/api';
import type { BookFormValues } from '../lib/schemas';
import type {
  Book,
  BookCatalogMeta,
  BookFilters,
  BookSeries,
  PaginatedResult,
} from '../types/database';

export function sanitizePostgrestFilter(raw: string): string {
  return raw.replace(/[(),.%*]/g, ' ').trim();
}

export async function listBooks(
  filters: BookFilters = {}
): Promise<PaginatedResult<Book>> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.typeId && filters.typeId !== 'all') {
    params.set('typeId', String(filters.typeId));
  }
  if (filters.genreId && filters.genreId !== 'all') {
    params.set('genreId', String(filters.genreId));
  }
  if (filters.availability && filters.availability !== 'all') {
    params.set('availability', filters.availability);
  }
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  params.set('page', String(Math.max(1, filters.page ?? 1)));
  params.set('pageSize', String(Math.max(1, Math.min(50, filters.pageSize ?? 12))));

  return apiRequest<PaginatedResult<Book>>(`/api/books?${params.toString()}`);
}

export async function getPublicCatalog(): Promise<Book[]> {
  const res = await apiRequest<{ data: Book[] }>('/api/books/public');
  return res.data;
}

export async function getCatalogMetadata(): Promise<BookCatalogMeta> {
  return apiRequest<BookCatalogMeta>('/api/books/meta');
}

export async function createBookSeries(params: {
  title: string;
  originalTitle?: string;
  country?: string;
  description?: string;
}): Promise<BookSeries> {
  const res = await apiRequest<{ data: BookSeries }>('/api/books/series', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export async function listAllAvailableBooks(): Promise<Book[]> {
  const res = await apiRequest<{ data: Book[] }>('/api/books/available');
  return res.data;
}

export async function getBookById(bookId: number | string): Promise<Book> {
  const res = await apiRequest<{ data: Book }>(
    `/api/books/${encodeURIComponent(String(bookId))}`
  );
  return res.data;
}

export async function getBookPreview(bookId: number | string): Promise<Book> {
  const res = await apiRequest<{ data: Book }>(
    `/api/books/${encodeURIComponent(String(bookId))}/preview`
  );
  return res.data;
}

function serializeBookPayload(values: BookFormValues) {
  return {
    title: values.title.trim(),
    typeId: values.typeId,
    seriesId: values.seriesId ? Number(values.seriesId) : null,
    volumeNumber: values.volumeNumber,
    author: values.author.trim(),
    illustrator: values.illustrator.trim() || null,
    publisher: values.publisher.trim() || null,
    releaseYear: values.releaseYear.trim()
      ? Number(values.releaseYear.trim())
      : null,
    isbn: values.isbn.trim() || null,
    ageRating: values.ageRating.trim() || null,
    stock: values.stock,
    synopsis: values.synopsis.trim(),
    coverUrl: values.coverUrl.trim() || null,
    genreIds: values.genreIds,
  };
}

export async function createBook(values: BookFormValues): Promise<Book> {
  const res = await apiRequest<{ data: Book }>('/api/books', {
    method: 'POST',
    body: JSON.stringify(serializeBookPayload(values)),
  });
  return res.data;
}

export async function updateBook(
  bookId: number | string,
  values: BookFormValues
): Promise<Book> {
  const res = await apiRequest<{ data: Book }>(
    `/api/books/${encodeURIComponent(String(bookId))}`,
    {
      method: 'PUT',
      body: JSON.stringify(serializeBookPayload(values)),
    }
  );
  return res.data;
}

export async function deleteBook(bookId: number): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/books/${bookId}`, {
    method: 'DELETE',
  });
}

const ALLOWED_COVER_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

export async function uploadBookCover(file: File): Promise<string> {
  if (!ALLOWED_COVER_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or SVG image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Cover image must be 5 MB or smaller.');
  }

  const formData = new FormData();
  formData.append('cover', file);

  const res = await apiRequest<{ coverUrl: string }>('/api/books/cover', {
    method: 'POST',
    body: formData,
  });
  return res.coverUrl;
}

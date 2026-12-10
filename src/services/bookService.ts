import { apiRequest } from '../lib/api';
import { getSupabaseClient, isSupabaseMode } from '../lib/supabase';
import type { BookFormValues } from '../lib/schemas';
import type {
  Book,
  BookCatalogMeta,
  BookFilters,
  BookSeries,
  BookType,
  Genre,
  PaginatedResult,
} from '../types/database';

export function sanitizePostgrestFilter(raw: string): string {
  return raw.replace(/[(),.%*]/g, ' ').trim();
}

const SUPABASE_BOOK_SELECT = `
  id, series_id, type_id, volume_number, title, author, illustrator,
  publisher, release_year, synopsis, cover_url, isbn, age_rating,
  stock, available_stock, created_at, updated_at,
  book_types(name),
  book_series(title),
  book_genres(genre_id, genres(name))
`;

function mapSupabaseBook(row: Record<string, unknown>): Book {
  const typeObj = row.book_types as { name?: string } | null;
  const seriesObj = row.book_series as { title?: string } | null;
  const bookGenres = Array.isArray(row.book_genres)
    ? (row.book_genres as Array<{
        genre_id?: number;
        genres?: { name?: string } | null;
      }>)
    : [];

  const genreIds: number[] = [];
  const genreNames: string[] = [];
  for (const bg of bookGenres) {
    if (bg.genre_id) genreIds.push(Number(bg.genre_id));
    if (bg.genres?.name) genreNames.push(String(bg.genres.name));
  }

  return {
    id: Number(row.id),
    series_id: row.series_id ? Number(row.series_id) : null,
    series_title: seriesObj?.title ? String(seriesObj.title) : null,
    type_id: Number(row.type_id),
    type_name: typeObj?.name ? String(typeObj.name) : '',
    volume_number: Number(row.volume_number ?? 1),
    title: String(row.title ?? ''),
    author: String(row.author ?? ''),
    illustrator: row.illustrator ? String(row.illustrator) : null,
    publisher: row.publisher ? String(row.publisher) : null,
    release_year: row.release_year ? Number(row.release_year) : null,
    synopsis: row.synopsis ? String(row.synopsis) : '',
    cover_url: row.cover_url ? String(row.cover_url) : null,
    isbn: row.isbn ? String(row.isbn) : null,
    age_rating: row.age_rating ? String(row.age_rating) : null,
    stock: Number(row.stock ?? 0),
    available_stock: Number(row.available_stock ?? 0),
    genres: genreNames,
    genre_ids: genreIds,
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

export async function listBooks(
  filters: BookFilters = {}
): Promise<PaginatedResult<Book>> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('books')
      .select(SUPABASE_BOOK_SELECT)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    let items = (data ?? []).map(mapSupabaseBook);
    const search = filters.search?.trim().toLowerCase();
    if (search) {
      items = items.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.author.toLowerCase().includes(search) ||
          (b.isbn ?? '').toLowerCase().includes(search) ||
          (b.series_title ?? '').toLowerCase().includes(search)
      );
    }
    if (filters.typeId && filters.typeId !== 'all') {
      items = items.filter((b) => b.type_id === Number(filters.typeId));
    }
    if (filters.genreId && filters.genreId !== 'all') {
      const gId = Number(filters.genreId);
      items = items.filter((b) => b.genre_ids.includes(gId));
    }
    if (filters.availability === 'available') {
      items = items.filter((b) => b.available_stock > 0);
    } else if (filters.availability === 'out_of_stock') {
      items = items.filter((b) => b.available_stock <= 0);
    }

    switch (filters.sortBy) {
      case 'title_asc':
        items.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'title_desc':
        items.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case 'year_desc':
        items.sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
        break;
      case 'available_desc':
        items.sort((a, b) => b.available_stock - a.available_stock);
        break;
      default:
        break;
    }

    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.max(1, Math.min(50, filters.pageSize ?? 12));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return { data: paged, total, page, pageSize, totalPages };
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('books')
      .select(SUPABASE_BOOK_SELECT)
      .order('created_at', { ascending: false })
      .limit(36);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSupabaseBook);
  }

  const res = await apiRequest<{ data: Book[] }>('/api/books/public');
  return res.data;
}

export async function getCatalogMetadata(): Promise<BookCatalogMeta> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const [typesRes, genresRes, seriesRes] = await Promise.all([
      sb.from('book_types').select('id, name, description').order('id'),
      sb.from('genres').select('id, name').order('name'),
      sb
        .from('book_series')
        .select('id, title, original_title, description, country')
        .order('title'),
    ]);
    if (typesRes.error) throw new Error(typesRes.error.message);
    if (genresRes.error) throw new Error(genresRes.error.message);
    if (seriesRes.error) throw new Error(seriesRes.error.message);
    return {
      types: (typesRes.data ?? []) as BookType[],
      genres: (genresRes.data ?? []) as Genre[],
      series: (seriesRes.data ?? []) as BookSeries[],
    };
  }

  return apiRequest<BookCatalogMeta>('/api/books/meta');
}

export async function createBookSeries(params: {
  title: string;
  originalTitle?: string;
  country?: string;
  description?: string;
}): Promise<BookSeries> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('book_series')
      .insert({
        title: params.title.trim(),
        original_title: params.originalTitle?.trim() || null,
        country: params.country?.trim() || null,
        description: params.description?.trim() || null,
      })
      .select('id, title, original_title, description, country')
      .single();
    if (error) throw new Error(error.message);
    return data as BookSeries;
  }

  const res = await apiRequest<{ data: BookSeries }>('/api/books/series', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export async function listAllAvailableBooks(): Promise<Book[]> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('books')
      .select(SUPABASE_BOOK_SELECT)
      .gt('available_stock', 0)
      .order('title');
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSupabaseBook);
  }

  const res = await apiRequest<{ data: Book[] }>('/api/books/available');
  return res.data;
}

export async function getBookById(bookId: number | string): Promise<Book> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('books')
      .select(SUPABASE_BOOK_SELECT)
      .eq('id', Number(bookId))
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseBook(data);
  }

  const res = await apiRequest<{ data: Book }>(
    `/api/books/${encodeURIComponent(String(bookId))}`
  );
  return res.data;
}

export async function getBookPreview(bookId: number | string): Promise<Book> {
  return getBookById(bookId);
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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const p = serializeBookPayload(values);
    const { data, error } = await sb
      .from('books')
      .insert({
        title: p.title,
        type_id: p.typeId,
        series_id: p.seriesId,
        volume_number: p.volumeNumber,
        author: p.author,
        illustrator: p.illustrator,
        publisher: p.publisher,
        release_year: p.releaseYear,
        isbn: p.isbn,
        age_rating: p.ageRating,
        stock: p.stock,
        available_stock: p.stock,
        synopsis: p.synopsis,
        cover_url: p.coverUrl,
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    if (p.genreIds.length > 0) {
      await sb.from('book_genres').insert(
        p.genreIds.map((genreId) => ({ book_id: data.id, genre_id: genreId }))
      );
    }
    return getBookById(Number(data.id));
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const p = serializeBookPayload(values);
    const existing = await getBookById(bookId);
    const loaned = Math.max(0, existing.stock - existing.available_stock);
    const nextAvailable = Math.max(0, p.stock - loaned);

    const { error } = await sb
      .from('books')
      .update({
        title: p.title,
        type_id: p.typeId,
        series_id: p.seriesId,
        volume_number: p.volumeNumber,
        author: p.author,
        illustrator: p.illustrator,
        publisher: p.publisher,
        release_year: p.releaseYear,
        isbn: p.isbn,
        age_rating: p.ageRating,
        stock: p.stock,
        available_stock: nextAvailable,
        synopsis: p.synopsis,
        cover_url: p.coverUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', Number(bookId));
    if (error) throw new Error(error.message);

    await sb.from('book_genres').delete().eq('book_id', Number(bookId));
    if (p.genreIds.length > 0) {
      await sb.from('book_genres').insert(
        p.genreIds.map((genreId) => ({
          book_id: Number(bookId),
          genre_id: genreId,
        }))
      );
    }
    return getBookById(bookId);
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('books').delete().eq('id', bookId);
    if (error) throw new Error(error.message);
    return;
  }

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

  if (isSupabaseMode) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Failed to read cover image.'));
      reader.readAsDataURL(file);
    });
  }

  const formData = new FormData();
  formData.append('cover', file);

  const res = await apiRequest<{ coverUrl: string }>('/api/books/cover', {
    method: 'POST',
    body: formData,
  });
  return res.coverUrl;
}

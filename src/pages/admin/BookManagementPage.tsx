import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCopy, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteBook,
  getCatalogMetadata,
  listBooks,
} from '../../services/bookService';
import { formatDate } from '../../lib/date';
import { getErrorMessage } from '../../lib/api';
import type { Book, BookFilters, BookType, Genre } from '../../types/database';
import { BookCover } from '../../components/ui/BookCover';
import { BookDropdown } from '../../components/ui/BookDropdown';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StockStatusChip } from '../../components/ui/StatusBadge';

export function BookManagementPage() {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeId, setTypeId] = useState<number | 'all'>('all');
  const [genreId, setGenreId] = useState<number | 'all'>('all');
  const [availability, setAvailability] =
    useState<NonNullable<BookFilters['availability']>>('all');
  const [sortBy, setSortBy] =
    useState<NonNullable<BookFilters['sortBy']>>('newest');
  const [page, setPage] = useState(1);

  const [bookTypes, setBookTypes] = useState<BookType[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  const pageSize = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    getCatalogMetadata()
      .then((meta) => {
        setBookTypes(meta.types);
        setGenres(meta.genres);
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const booksRes = await listBooks({
        search: debouncedSearch,
        typeId,
        genreId,
        availability,
        sortBy,
        page,
        pageSize,
      });
      setBooks(booksRes.data);
      setTotal(booksRes.total);
      setTotalPages(booksRes.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch book inventory.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeId, genreId, availability, sortBy, page]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  const handleDelete = async () => {
    if (!bookToDelete) return;
    setDeleting(true);
    try {
      await deleteBook(bookToDelete.id);
      toast.success(
        'Book removed',
        `"${bookToDelete.title}" has been deleted from the catalog.`
      );
      setBookToDelete(null);
      await loadBooks();
    } catch (err) {
      toast.error('Cannot delete book', getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#B68ADB]/40 pb-4 sm:flex-row sm:items-end">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Book Management
        </h1>

        <Link
          to="/admin/books/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#7B51A6] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#62427F]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Book
        </Link>
      </header>

      <section className="grid gap-3 rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="admin-book-search"
            className="block text-xs font-semibold text-[#30243F]"
          >
            Search Title, Author, or ISBN
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#62427F]"
              aria-hidden="true"
            />
            <input
              id="admin-book-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog..."
              className="min-h-11 w-full rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] py-2 pr-3 pl-9 text-sm text-[#30243F]"
            />
          </div>
        </div>

        <BookDropdown
          id="admin-book-type"
          label="Book Format"
          value={String(typeId)}
          options={[
            { value: 'all', label: 'All Formats' },
            ...bookTypes.map((bt) => ({
              value: String(bt.id),
              label: bt.name,
            })),
          ]}
          onChange={(val) => {
            setTypeId(val === 'all' ? 'all' : Number(val));
            setPage(1);
          }}
        />

        <BookDropdown
          id="admin-book-genre"
          label="Genre"
          value={String(genreId)}
          options={[
            { value: 'all', label: 'All Genres' },
            ...genres.map((g) => ({
              value: String(g.id),
              label: g.name,
            })),
          ]}
          onChange={(val) => {
            setGenreId(val === 'all' ? 'all' : Number(val));
            setPage(1);
          }}
        />

        <BookDropdown
          id="admin-book-avail"
          label="Stock Status"
          value={availability}
          options={[
            { value: 'all', label: 'All Stock Levels' },
            { value: 'available', label: 'Available Only' },
            { value: 'out_of_stock', label: 'Out of Stock' },
          ]}
          onChange={(val) => {
            setAvailability(val as NonNullable<BookFilters['availability']>);
            setPage(1);
          }}
        />

        <BookDropdown
          id="admin-book-sort"
          label="Sort Order"
          value={sortBy}
          options={[
            { value: 'newest', label: 'Recently Added' },
            { value: 'title_asc', label: 'Title (A to Z)' },
            { value: 'title_desc', label: 'Title (Z to A)' },
            { value: 'year_desc', label: 'Release Year' },
            { value: 'available_desc', label: 'Most Available' },
          ]}
          onChange={(val) => {
            setSortBy(val as NonNullable<BookFilters['sortBy']>);
            setPage(1);
          }}
        />
      </section>

      {loading ? (
        <LoadingState label="Loading book inventory..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadBooks();
          }}
        />
      ) : books.length === 0 ? (
        <EmptyState
          icon={<BookCopy className="h-6 w-6" />}
          title="No books found"
          description="No catalog titles matched your search or filter settings. Add a new book or clear your filters."
          action={
            <Link
              to="/admin/books/new"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#7B51A6] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#62427F]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Book
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 text-xs font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-3 pr-4">Volume</th>
                  <th className="py-3 pr-4">Format &amp; Series</th>
                  <th className="py-3 pr-4">ISBN</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-[#F6EAFB]/75">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <BookCover
                          coverUrl={book.cover_url}
                          title={book.title}
                          category={book.type_name}
                          className="h-14 w-10 shrink-0 rounded border border-[#B68ADB]/40"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#30243F]">
                            {book.title}
                          </p>
                          <p className="text-xs text-[#62427F]">
                            {book.author}
                            {book.release_year ? ` (${book.release_year})` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#49345F]">
                      <p className="font-semibold">{book.type_name}</p>
                      <p className="text-[#62427F]">
                        {book.series_title
                          ? `${book.series_title} · Vol. ${book.volume_number}`
                          : `Vol. ${book.volume_number}`}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-[#49345F]">
                      {book.isbn || 'N/A'}
                    </td>
                    <td className="py-3.5 pr-4">
                      <StockStatusChip
                        available={book.available_stock}
                        stock={book.stock}
                      />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedBook(book)}
                          aria-label={`Inspect ${book.title}`}
                          icon={<Eye className="h-4 w-4" />}
                        >
                          Details
                        </Button>
                        <Link
                          to={`/admin/books/${book.id}/chapters`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#9065BB]/50 bg-[#FCF7FD] px-3 py-1.5 text-xs font-medium text-[#49345F] hover:bg-[#EBDCF7]"
                        >
                          Chapters
                        </Link>
                        <Link
                          to={`/admin/books/${book.id}/edit`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] px-3 py-1.5 text-xs font-medium text-[#49345F] hover:bg-[#EBDCF7]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setBookToDelete(book)}
                          aria-label={`Delete ${book.title}`}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selectedBook)}
        onClose={() => setSelectedBook(null)}
        title={selectedBook?.title ?? 'Book Details'}
        description={
          selectedBook
            ? `by ${selectedBook.author}${selectedBook.illustrator ? ` · Illus. ${selectedBook.illustrator}` : ''}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedBook ? (
          <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
            <BookCover
              coverUrl={selectedBook.cover_url}
              title={selectedBook.title}
              category={selectedBook.type_name}
              className="aspect-[3/4] w-full rounded-lg border border-[#B68ADB]/40"
            />
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <StockStatusChip
                  available={selectedBook.available_stock}
                  stock={selectedBook.stock}
                />
                {selectedBook.age_rating ? (
                  <span className="rounded-md border border-[#9065BB]/40 bg-[#EBDCF7] px-2.5 py-1 text-xs font-semibold text-[#49345F]">
                    {selectedBook.age_rating}
                  </span>
                ) : null}
              </div>
              <dl className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <dt className="font-semibold text-[#62427F]">Format</dt>
                  <dd className="mt-0.5 text-[#30243F]">
                    {selectedBook.type_name}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#62427F]">Series &amp; Vol.</dt>
                  <dd className="mt-0.5 text-[#30243F]">
                    {selectedBook.series_title
                      ? `${selectedBook.series_title} (Vol. ${selectedBook.volume_number})`
                      : `Standalone (Vol. ${selectedBook.volume_number})`}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#62427F]">ISBN</dt>
                  <dd className="mt-0.5 font-mono text-[#30243F]">
                    {selectedBook.isbn || 'N/A'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#62427F]">Publisher</dt>
                  <dd className="mt-0.5 text-[#30243F]">
                    {selectedBook.publisher || 'Not listed'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#62427F]">Release Year</dt>
                  <dd className="mt-0.5 text-[#30243F] tabular-nums">
                    {selectedBook.release_year || 'Not listed'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#62427F]">Updated</dt>
                  <dd className="mt-0.5 text-[#30243F] tabular-nums">
                    {formatDate(selectedBook.updated_at)}
                  </dd>
                </div>
              </dl>
              {selectedBook.genres.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-[#62427F]">Genres</p>
                  <p className="mt-1 text-xs text-[#49345F]">
                    {selectedBook.genres.join(', ')}
                  </p>
                </div>
              ) : null}
              <div>
                <p className="text-xs font-semibold text-[#62427F]">Synopsis</p>
                <p className="mt-1 text-xs leading-relaxed text-[#49345F]">
                  {selectedBook.synopsis || 'No synopsis provided.'}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(bookToDelete)}
        onClose={() => setBookToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        variant="danger"
        title="Delete Book Record"
        message={`Permanently delete "${bookToDelete?.title ?? ''}" from the library catalog? Books with borrowing history cannot be deleted.`}
        confirmLabel="Delete Book"
      />
    </div>
  );
}

import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  createBook,
  createBookSeries,
  getBookById,
  getCatalogMetadata,
  updateBook,
  uploadBookCover,
} from '../../services/bookService';
import { bookFormSchema, type BookFormValues } from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import type { BookSeries, BookType, Genre } from '../../types/database';
import { BookCover } from '../../components/ui/BookCover';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

export function BookFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [bookTypes, setBookTypes] = useState<BookType[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [seriesList, setSeriesList] = useState<BookSeries[]>([]);

  // Inline series creation modal
  const [seriesModalOpen, setSeriesModalOpen] = useState(false);
  const [newSeriesTitle, setNewSeriesTitle] = useState('');
  const [newSeriesCountry, setNewSeriesCountry] = useState('');
  const [savingSeries, setSavingSeries] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookFormValues>({
    resolver: zodResolver(bookFormSchema),
    defaultValues: {
      title: '',
      typeId: 1,
      seriesId: '',
      volumeNumber: 1,
      author: '',
      illustrator: '',
      publisher: '',
      releaseYear: String(new Date().getFullYear()),
      isbn: '',
      ageRating: '13+',
      stock: 1,
      synopsis: '',
      coverUrl: '',
      genreIds: [],
    },
  });

  const watchedCoverUrl = watch('coverUrl');
  const watchedTitle = watch('title');
  const watchedTypeId = watch('typeId');
  const watchedSeriesId = watch('seriesId');
  const watchedReleaseYear = watch('releaseYear');
  const watchedAgeRating = watch('ageRating');
  const watchedGenreIds = watch('genreIds');

  const releaseYearOptions = useMemo(() => {
    const maxYear = new Date().getFullYear() + 1;
    const years: { value: string; label: string }[] = [
      { value: '', label: 'Not specified' },
    ];
    for (let y = maxYear; y >= 1901; y -= 1) {
      years.push({ value: String(y), label: String(y) });
    }
    return years;
  }, []);

  const selectedTypeName =
    bookTypes.find((bt) => bt.id === Number(watchedTypeId))?.name ??
    'Light Novel';

  useEffect(() => {
    let active = true;
    setLoadingInitial(true);
    setLoadError(null);

    Promise.all([
      getCatalogMetadata(),
      id ? getBookById(id) : Promise.resolve(null),
    ])
      .then(([meta, book]) => {
        if (!active) return;
        setBookTypes(meta.types);
        setGenres(meta.genres);
        setSeriesList(meta.series);

        if (book) {
          reset({
            title: book.title,
            typeId: book.type_id,
            seriesId: book.series_id ? String(book.series_id) : '',
            volumeNumber: book.volume_number,
            author: book.author,
            illustrator: book.illustrator ?? '',
            publisher: book.publisher ?? '',
            releaseYear: book.release_year ? String(book.release_year) : '',
            isbn: book.isbn ?? '',
            ageRating: book.age_rating ?? '',
            stock: book.stock,
            synopsis: book.synopsis ?? '',
            coverUrl: book.cover_url ?? '',
            genreIds: book.genre_ids,
          });
        } else if (meta.types[0]) {
          setValue('typeId', meta.types[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getErrorMessage(err, 'Unable to load book form data.'));
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });

    return () => {
      active = false;
    };
  }, [id, reset, setValue]);

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const publicUrl = await uploadBookCover(file);
      setValue('coverUrl', publicUrl, { shouldDirty: true });
      toast.success('Cover uploaded', 'Image saved to local library uploads.');
    } catch (err) {
      toast.error('Upload failed', getErrorMessage(err));
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const toggleGenre = (genreId: number) => {
    const next = watchedGenreIds.includes(genreId)
      ? watchedGenreIds.filter((g) => g !== genreId)
      : [...watchedGenreIds, genreId];
    setValue('genreIds', next, { shouldDirty: true });
  };

  const handleCreateSeries = async () => {
    if (!newSeriesTitle.trim()) {
      toast.error('Title required', 'Enter a series title first.');
      return;
    }
    setSavingSeries(true);
    try {
      const created = await createBookSeries({
        title: newSeriesTitle.trim(),
        country: newSeriesCountry.trim() || undefined,
      });
      setSeriesList((prev) =>
        [...prev, created].sort((a, b) => a.title.localeCompare(b.title))
      );
      setValue('seriesId', String(created.id), { shouldDirty: true });
      setNewSeriesTitle('');
      setNewSeriesCountry('');
      setSeriesModalOpen(false);
      toast.success('Series added', `"${created.title}" is now selected.`);
    } catch (err) {
      toast.error('Failed to add series', getErrorMessage(err));
    } finally {
      setSavingSeries(false);
    }
  };

  const onSubmit = async (values: BookFormValues) => {
    try {
      if (isEditing && id) {
        await updateBook(id, values);
        toast.success('Book updated', `"${values.title}" changes have been saved.`);
      } else {
        await createBook(values);
        toast.success('Book cataloged', `"${values.title}" was added to the library.`);
      }
      navigate('/admin/books');
    } catch (err) {
      toast.error('Save failed', getErrorMessage(err));
    }
  };

  if (loadingInitial) {
    return <LoadingState label="Loading book metadata..." />;
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/books"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#62427F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Book Management
        </Link>
        <ErrorState message={loadError} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B68ADB]/40 pb-5">
        <div>
          <Link
            to="/admin/books"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#62427F] hover:text-[#30243F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Book Management
          </Link>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
            {isEditing ? 'Edit Catalog Record' : 'Add New Book'}
          </h1>
          <p className="mt-1 text-sm text-[#62427F]">
            {isEditing
              ? 'Update bibliographic details, genres, or stock levels safely against active loans.'
              : 'Catalog a new volume with format, series, genres, stock count, and cover art.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
        className="grid gap-6 rounded-2xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-8 lg:grid-cols-[240px_1fr]"
      >
        <div className="space-y-4">
          <div className="aspect-[3/4] overflow-hidden rounded-xl border border-[#B68ADB]/45 bg-[#30243F]">
            <BookCover
              coverUrl={watchedCoverUrl}
              title={watchedTitle || 'Preview'}
              category={selectedTypeName}
              className="h-full w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3 py-2 text-xs font-semibold text-[#49345F] hover:bg-[#EBDCF7]">
              <ImagePlus className="h-4 w-4 text-[#62427F]" aria-hidden="true" />
              <span>{uploadingCover ? 'Uploading cover...' : 'Upload Cover Image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                disabled={uploadingCover}
                onChange={(e) => {
                  void handleCoverUpload(e);
                }}
                className="sr-only"
              />
            </label>

            {watchedCoverUrl ? (
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => setValue('coverUrl', '', { shouldDirty: true })}
              >
                Use Default Format Cover
              </Button>
            ) : null}

            <p className="text-[11px] leading-relaxed text-[#62427F]">
              Uploads to local library storage under{' '}
              <code className="font-mono">/uploads/covers/</code> (max 5 MB).
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="book-title"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Volume Title *
              </label>
              <input
                id="book-title"
                type="text"
                placeholder="Enter full book or volume title"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
                {...register('title')}
              />
              {errors.title ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.title.message}
                </p>
              ) : null}
            </div>

            <div>
              <SelectDropdown
                id="book-type"
                label="Book Format *"
                value={String(watchedTypeId)}
                options={bookTypes.map((bt) => ({
                  value: String(bt.id),
                  label: bt.name,
                }))}
                onChange={(val) =>
                  setValue('typeId', Number(val), { shouldValidate: true })
                }
              />
              {errors.typeId ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.typeId.message}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSeriesModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#62427F] hover:text-[#30243F]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  New Series
                </button>
              </div>
              <SelectDropdown
                id="book-series"
                label="Series (Optional)"
                value={watchedSeriesId}
                options={[
                  { value: '', label: 'Standalone Volume' },
                  ...seriesList.map((s) => ({
                    value: String(s.id),
                    label: s.title,
                  })),
                ]}
                onChange={(val) =>
                  setValue('seriesId', val, { shouldValidate: true })
                }
              />
            </div>

            <div>
              <label
                htmlFor="book-volume"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Volume Number *
              </label>
              <input
                id="book-volume"
                type="number"
                step="0.5"
                min="0.1"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F] tabular-nums"
                {...register('volumeNumber')}
              />
              {errors.volumeNumber ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.volumeNumber.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-stock"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Total Stock Quantity *
              </label>
              <input
                id="book-stock"
                type="number"
                min={0}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F] tabular-nums"
                {...register('stock')}
              />
              {errors.stock ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.stock.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-author"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Author *
              </label>
              <input
                id="book-author"
                type="text"
                placeholder="Author name"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
                {...register('author')}
              />
              {errors.author ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.author.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-illustrator"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Illustrator (Optional)
              </label>
              <input
                id="book-illustrator"
                type="text"
                placeholder="Illustrator or artist"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
                {...register('illustrator')}
              />
            </div>

            <div>
              <label
                htmlFor="book-publisher"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Publisher
              </label>
              <input
                id="book-publisher"
                type="text"
                placeholder="Publishing house"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
                {...register('publisher')}
              />
            </div>

            <div>
              <SelectDropdown
                id="book-year"
                label="Publication Year (1901+)"
                value={watchedReleaseYear}
                options={releaseYearOptions}
                onChange={(val) =>
                  setValue('releaseYear', val, { shouldValidate: true })
                }
              />
              {errors.releaseYear ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.releaseYear.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-isbn"
                className="block text-sm font-semibold text-[#30243F]"
              >
                ISBN (Optional)
              </label>
              <input
                id="book-isbn"
                type="text"
                placeholder="9781974725762"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 font-mono text-sm text-[#30243F]"
                {...register('isbn')}
              />
              {errors.isbn ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.isbn.message}
                </p>
              ) : null}
            </div>

            <div>
              <SelectDropdown
                id="book-age-rating"
                label="Age Rating"
                value={watchedAgeRating}
                options={[
                  { value: '', label: 'Unrated' },
                  { value: 'All Ages', label: 'All Ages' },
                  { value: '13+', label: '13+' },
                  { value: '15+', label: '15+' },
                  { value: '17+', label: '17+' },
                ]}
                onChange={(val) =>
                  setValue('ageRating', val, { shouldValidate: true })
                }
              />
            </div>

            <div className="sm:col-span-2">
              <p className="block text-sm font-semibold text-[#30243F]">
                Genres
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {genres.map((genre) => {
                  const selected = watchedGenreIds.includes(genre.id);
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      onClick={() => toggleGenre(genre.id)}
                      aria-pressed={selected}
                      className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#62427F] bg-[#30243F] text-[#F0CDEB]'
                          : 'border-[#B68ADB]/50 bg-[#F6EAFB] text-[#49345F] hover:bg-[#EBDCF7]'
                      }`}
                    >
                      {genre.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="book-cover-url"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Cover Image URL (Optional)
              </label>
              <input
                id="book-cover-url"
                type="text"
                placeholder="/covers/cover-literature.svg or uploaded path"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-xs text-[#30243F]"
                {...register('coverUrl')}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="book-synopsis"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Synopsis
              </label>
              <textarea
                id="book-synopsis"
                rows={4}
                placeholder="Brief summary of the book plot or contents..."
                className="mt-1.5 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 text-sm text-[#30243F]"
                {...register('synopsis')}
              />
              {errors.synopsis ? (
                <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                  {errors.synopsis.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#B68ADB]/35 pt-5 sm:flex-row sm:justify-end">
            <Link
              to="/admin/books"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-4 py-2 text-sm font-medium text-[#49345F] hover:bg-[#EBDCF7]"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting || uploadingCover}
              icon={<Save className="h-4 w-4" />}
            >
              {isEditing ? 'Save Changes' : 'Save New Book'}
            </Button>
          </div>
        </div>
      </form>

      <Modal
        open={seriesModalOpen}
        onClose={() => setSeriesModalOpen(false)}
        title="Add New Book Series"
        description="Group multi-volume Light Novels, Manga, or Manhwa under a series."
        maxWidthClass="max-w-md"
        disableClose={savingSeries}
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor="new-series-title"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Series Title *
            </label>
            <input
              id="new-series-title"
              type="text"
              value={newSeriesTitle}
              onChange={(e) => setNewSeriesTitle(e.target.value)}
              placeholder="e.g. Witch Hat Atelier"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
            />
          </div>
          <div>
            <label
              htmlFor="new-series-country"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Country of Origin (Optional)
            </label>
            <input
              id="new-series-country"
              type="text"
              value={newSeriesCountry}
              onChange={(e) => setNewSeriesCountry(e.target.value)}
              placeholder="e.g. Japan, South Korea, China"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setSeriesModalOpen(false)}
              disabled={savingSeries}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={savingSeries}
              onClick={() => {
                void handleCreateSeries();
              }}
            >
              Create Series
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

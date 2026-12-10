import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { getBookById } from '../../services/bookService';
import {
  createChapter,
  deleteChapter,
  listNovelChapters,
  reorderChapters,
  updateChapter,
} from '../../services/chapterService';
import { getErrorMessage } from '../../lib/api';
import type { Book, Chapter, ChapterStatus } from '../../types/database';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { BookDropdown } from '../../components/ui/BookDropdown';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

export function ChapterManagementPage() {
  const { id } = useParams<{ id: string }>();
  const novelId = Number(id);
  const toast = useToast();

  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [chapterNumber, setChapterNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<ChapterStatus>('published');
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!Number.isInteger(novelId) || novelId <= 0) {
      setError('Invalid novel ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [bookData, chapterRes] = await Promise.all([
        getBookById(novelId),
        listNovelChapters(novelId, { includeDrafts: true }),
      ]);
      setBook(bookData);
      setChapters(chapterRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [novelId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateForm = () => {
    const maxNum = chapters.reduce(
      (max, ch) => Math.max(max, ch.chapter_number),
      0
    );
    setEditingChapter(null);
    setChapterNumber(String(maxNum + 1));
    setTitle('');
    setContent('');
    setStatus('published');
    setShowForm(true);
  };

  const openEditForm = (ch: Chapter) => {
    setEditingChapter(ch);
    setChapterNumber(String(ch.chapter_number));
    setTitle(ch.title);
    setContent(ch.content);
    setStatus(ch.publication_status);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(chapterNumber);
    if (!Number.isInteger(num) || num <= 0) {
      toast.error('Chapter number must be a positive whole number.');
      return;
    }
    if (!title.trim() || !content.trim()) {
      toast.error('Chapter title and content are required.');
      return;
    }

    setSaving(true);
    try {
      if (editingChapter) {
        await updateChapter(editingChapter.id, {
          chapter_number: num,
          title: title.trim(),
          content: content.trim(),
          publication_status: status,
        });
        toast.success(`Chapter ${num} updated.`);
      } else {
        await createChapter(novelId, {
          chapter_number: num,
          title: title.trim(),
          content: content.trim(),
          publication_status: status,
        });
        toast.success(`Chapter ${num} added to novel.`);
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= chapters.length) return;

    const nextOrder = [...chapters];
    const [moved] = nextOrder.splice(index, 1);
    if (!moved) return;
    nextOrder.splice(targetIdx, 0, moved);

    setReordering(true);
    try {
      const updated = await reorderChapters(
        novelId,
        nextOrder.map((ch) => ch.id)
      );
      setChapters(updated);
      toast.success('Chapter order updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteChapter(deleteTarget.id);
      toast.success(
        `Deleted Chapter ${deleteTarget.chapter_number}. Parent novel preserved.`
      );
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading novel chapters..." />;
  }

  if (error || !book) {
    return (
      <ErrorState
        message={error ?? 'Novel not found.'}
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/books"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#595279] hover:text-[#303242]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Book Management
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold text-[#303242]">
            Chapters: {book.title}
          </h1>
          <p className="text-sm text-[#595279]">
            {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} ·
            Author: {book.author}
          </p>
        </div>

        <Button onClick={openCreateForm} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Chapter
        </Button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[#B7A5D3]/50 bg-[#FCF7FD] p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#D8AFDC]/40 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#303242]">
              {editingChapter
                ? `Edit Chapter ${editingChapter.chapter_number}`
                : 'New Chapter'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#69699A] hover:text-[#303242]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4A4566]">
                Chapter Number
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={chapterNumber}
                onChange={(e) => setChapterNumber(e.target.value)}
                required
                className="w-full rounded-lg border border-[#B7A5D3]/60 bg-white px-3 py-2 text-sm text-[#303242] focus:border-[#595279] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#4A4566]">
                Chapter Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter chapter title"
                required
                className="w-full rounded-lg border border-[#B7A5D3]/60 bg-white px-3 py-2 text-sm text-[#303242] focus:border-[#595279] focus:outline-none"
              />
            </div>

            <div>
              <BookDropdown
                id="chapter-status"
                label="Status"
                value={status}
                onChange={(val) => setStatus(val as ChapterStatus)}
                options={[
                  { value: 'published', label: 'Published' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4A4566]">
              Chapter Content
            </label>
            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write or paste chapter prose..."
              required
              className="w-full rounded-lg border border-[#B7A5D3]/60 bg-white px-3 py-2 font-serif text-sm text-[#303242] focus:border-[#595279] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Chapter'}
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-[#B7A5D3]/45 bg-[#FCF7FD]">
        {chapters.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#595279]">
            No chapters yet. Click &ldquo;Add Chapter&rdquo; to create the
            first chapter.
          </div>
        ) : (
          <ul className="divide-y divide-[#D8AFDC]/40">
            {chapters.map((ch, idx) => (
              <li
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F7EAF7]/55"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#69699A]">
                      Chapter {ch.chapter_number}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        ch.publication_status === 'published'
                          ? 'bg-[#E6C5E6]/65 text-[#4A4566]'
                          : 'bg-[#B7A5D3]/30 text-[#595279]'
                      }`}
                    >
                      {ch.publication_status}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-serif text-sm font-medium text-[#303242]">
                    {ch.title}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, -1)}
                    disabled={idx === 0 || reordering}
                    aria-label={`Move chapter ${ch.chapter_number} up`}
                    className="rounded-lg border border-[#B7A5D3]/45 p-1.5 text-[#595279] hover:bg-[#E6C5E6]/40 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, 1)}
                    disabled={idx === chapters.length - 1 || reordering}
                    aria-label={`Move chapter ${ch.chapter_number} down`}
                    className="rounded-lg border border-[#B7A5D3]/45 p-1.5 text-[#595279] hover:bg-[#E6C5E6]/40 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    to={`/books/${novelId}/chapters/${ch.chapter_number}`}
                    aria-label={`Read chapter ${ch.chapter_number}`}
                    className="rounded-lg border border-[#B7A5D3]/45 p-1.5 text-[#595279] hover:bg-[#E6C5E6]/40"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditForm(ch)}
                    aria-label={`Edit chapter ${ch.chapter_number}`}
                    className="rounded-lg border border-[#B7A5D3]/45 p-1.5 text-[#595279] hover:bg-[#E6C5E6]/40"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ch)}
                    aria-label={`Delete chapter ${ch.chapter_number}`}
                    className="rounded-lg border border-[#B7A5D3]/45 p-1.5 text-[#856D9F] hover:bg-[#E6C5E6]/60 hover:text-[#303242]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Chapter"
        message={
          deleteTarget
            ? `Delete Chapter ${deleteTarget.chapter_number}: "${deleteTarget.title}"? The parent novel "${book.title}" will remain intact.`
            : ''
        }
        confirmLabel="Delete Chapter"
        loading={deleting}
        variant="danger"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

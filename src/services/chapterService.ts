import { apiRequest } from '../lib/api';
import type {
  Chapter,
  ChapterNavigation,
  ChapterPayload,
  ReadingProgress,
} from '../types/database';

export async function listNovelChapters(
  novelId: number,
  options: { includeDrafts?: boolean } = {}
): Promise<{ data: Chapter[]; total: number }> {
  const params = new URLSearchParams();
  if (options.includeDrafts) {
    params.set('includeDrafts', 'true');
  }
  const qs = params.toString();
  return apiRequest<{ data: Chapter[]; total: number }>(
    `/api/chapters/novel/${novelId}${qs ? `?${qs}` : ''}`
  );
}

export async function getNovelChapter(
  novelId: number,
  chapterNumber: number
): Promise<{ data: Chapter; navigation: ChapterNavigation }> {
  return apiRequest<{ data: Chapter; navigation: ChapterNavigation }>(
    `/api/chapters/novel/${novelId}/${chapterNumber}`
  );
}

export async function getReadingProgress(
  novelId: number
): Promise<ReadingProgress | null> {
  const res = await apiRequest<{ data: ReadingProgress | null }>(
    `/api/chapters/progress/${novelId}`
  );
  return res.data;
}

export async function saveReadingProgress(
  novelId: number,
  payload: { chapter_id: number; last_read_position?: number }
): Promise<ReadingProgress | null> {
  const res = await apiRequest<{ data: ReadingProgress | null }>(
    `/api/chapters/progress/${novelId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function createChapter(
  novelId: number,
  payload: ChapterPayload
): Promise<Chapter> {
  const res = await apiRequest<{ data: Chapter }>(
    `/api/chapters/novel/${novelId}`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function updateChapter(
  chapterId: number,
  payload: Partial<ChapterPayload>
): Promise<Chapter> {
  const res = await apiRequest<{ data: Chapter }>(`/api/chapters/${chapterId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteChapter(chapterId: number): Promise<void> {
  await apiRequest<{ success: boolean }>(`/api/chapters/${chapterId}`, {
    method: 'DELETE',
  });
}

export async function reorderChapters(
  novelId: number,
  chapterIds: number[]
): Promise<Chapter[]> {
  const res = await apiRequest<{ data: Chapter[] }>(
    `/api/chapters/novel/${novelId}/reorder`,
    {
      method: 'POST',
      body: JSON.stringify({ chapterIds }),
    }
  );
  return res.data;
}

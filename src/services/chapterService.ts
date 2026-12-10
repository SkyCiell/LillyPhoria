import { apiRequest } from '../lib/api';
import { getSupabaseClient, isSupabaseMode } from '../lib/supabase';
import type {
  Chapter,
  ChapterNavigation,
  ChapterPayload,
  ReadingProgress,
} from '../types/database';

function mapSupabaseChapter(row: Record<string, unknown>): Chapter {
  return {
    id: Number(row.id),
    novel_id: Number(row.novel_id),
    chapter_number: Number(row.chapter_number),
    title: String(row.title ?? ''),
    content: String(row.content ?? ''),
    publication_status:
      row.publication_status === 'draft' ? 'draft' : 'published',
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

async function getSupabaseProfileId(): Promise<number | null> {
  const sb = getSupabaseClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  return data ? Number(data.id) : null;
}

export async function listNovelChapters(
  novelId: number,
  options: { includeDrafts?: boolean } = {}
): Promise<{ data: Chapter[]; total: number }> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    let query = sb
      .from('chapters')
      .select('*')
      .eq('novel_id', novelId)
      .order('chapter_number', { ascending: true });

    if (!options.includeDrafts) {
      query = query.eq('publication_status', 'published');
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const chapters = (data ?? []).map(mapSupabaseChapter);
    return { data: chapters, total: chapters.length };
  }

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
  if (isSupabaseMode) {
    const { data: chapters } = await listNovelChapters(novelId);
    const idx = chapters.findIndex((c) => c.chapter_number === chapterNumber);
    const current = chapters[idx];
    if (!current) throw new Error('Chapter not found.');
    const prev = idx > 0 ? chapters[idx - 1] : null;
    const next = idx < chapters.length - 1 ? chapters[idx + 1] : null;
    return {
      data: current,
      navigation: {
        position: idx + 1,
        total: chapters.length,
        prev_chapter_number: prev ? prev.chapter_number : null,
        next_chapter_number: next ? next.chapter_number : null,
      },
    };
  }

  return apiRequest<{ data: Chapter; navigation: ChapterNavigation }>(
    `/api/chapters/novel/${novelId}/${chapterNumber}`
  );
}

export async function getReadingProgress(
  novelId: number
): Promise<ReadingProgress | null> {
  if (isSupabaseMode) {
    const profileId = await getSupabaseProfileId();
    if (!profileId) return null;

    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('reading_progress')
      .select('*, chapter:chapters(chapter_number, title)')
      .eq('user_id', profileId)
      .eq('novel_id', novelId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const ch = (data.chapter as { chapter_number?: number; title?: string } | null) ?? null;
    return {
      id: Number(data.id),
      user_id: Number(data.user_id),
      novel_id: Number(data.novel_id),
      chapter_id: data.chapter_id ? Number(data.chapter_id) : null,
      chapter_number: ch?.chapter_number ? Number(ch.chapter_number) : null,
      chapter_title: ch?.title ? String(ch.title) : null,
      last_read_position: Number(data.last_read_position ?? 0),
      updated_at: String(data.updated_at ?? ''),
    };
  }

  const res = await apiRequest<{ data: ReadingProgress | null }>(
    `/api/chapters/progress/${novelId}`
  );
  return res.data;
}

export async function saveReadingProgress(
  novelId: number,
  payload: { chapter_id: number; last_read_position?: number }
): Promise<ReadingProgress | null> {
  if (isSupabaseMode) {
    const profileId = await getSupabaseProfileId();
    if (!profileId) return null;

    const sb = getSupabaseClient();
    const { error } = await sb.from('reading_progress').upsert(
      {
        user_id: profileId,
        novel_id: novelId,
        chapter_id: payload.chapter_id,
        last_read_position: Math.max(
          0,
          Math.min(100, Math.round(payload.last_read_position ?? 0))
        ),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,novel_id' }
    );
    if (error) throw new Error(error.message);
    return getReadingProgress(novelId);
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('chapters')
      .insert({
        novel_id: novelId,
        chapter_number: payload.chapter_number,
        title: payload.title.trim(),
        content: payload.content.trim(),
        publication_status: payload.publication_status,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(
          `Chapter ${payload.chapter_number} already exists for this novel.`
        );
      }
      throw new Error(error.message);
    }
    return mapSupabaseChapter(data);
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('chapters')
      .update({
        ...(payload.chapter_number !== undefined
          ? { chapter_number: payload.chapter_number }
          : {}),
        ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
        ...(payload.content !== undefined
          ? { content: payload.content.trim() }
          : {}),
        ...(payload.publication_status !== undefined
          ? { publication_status: payload.publication_status }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', chapterId)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(
          `Chapter ${payload.chapter_number ?? ''} already exists for this novel.`
        );
      }
      throw new Error(error.message);
    }
    return mapSupabaseChapter(data);
  }

  const res = await apiRequest<{ data: Chapter }>(`/api/chapters/${chapterId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteChapter(chapterId: number): Promise<void> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('chapters').delete().eq('id', chapterId);
    if (error) throw new Error(error.message);
    return;
  }

  await apiRequest<{ success: boolean }>(`/api/chapters/${chapterId}`, {
    method: 'DELETE',
  });
}

export async function reorderChapters(
  novelId: number,
  chapterIds: number[]
): Promise<Chapter[]> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    for (let i = 0; i < chapterIds.length; i += 1) {
      const { error } = await sb
        .from('chapters')
        .update({ chapter_number: 100000 + i + 1 })
        .eq('id', chapterIds[i])
        .eq('novel_id', novelId);
      if (error) throw new Error(error.message);
    }
    for (let i = 0; i < chapterIds.length; i += 1) {
      const { error } = await sb
        .from('chapters')
        .update({ chapter_number: i + 1 })
        .eq('id', chapterIds[i])
        .eq('novel_id', novelId);
      if (error) throw new Error(error.message);
    }
    const { data } = await listNovelChapters(novelId, { includeDrafts: true });
    return data;
  }

  const res = await apiRequest<{ data: Chapter[] }>(
    `/api/chapters/novel/${novelId}/reorder`,
    {
      method: 'POST',
      body: JSON.stringify({ chapterIds }),
    }
  );
  return res.data;
}

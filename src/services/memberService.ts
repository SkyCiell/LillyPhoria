import { apiRequest } from '../lib/api';
import { getSupabaseClient, isSupabaseMode } from '../lib/supabase';
import type {
  MemberListItem,
  PaginatedResult,
  Profile,
  TransactionWithRelations,
  UserRole,
} from '../types/database';
import { getMyTransactions } from './transactionService';

function mapProfile(row: Record<string, unknown>): Profile {
  return {
    id: Number(row.id),
    full_name: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    student_number: row.student_number ? String(row.student_number) : null,
    role: row.role === 'admin' ? 'admin' : 'student',
    is_active: Boolean(row.is_active ?? true),
    created_at: String(row.created_at ?? ''),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function listMembers(params: {
  search?: string;
  role?: 'all' | UserRole;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResult<MemberListItem>> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const [profilesRes, txRes] = await Promise.all([
      sb.from('profiles').select('*').order('created_at', { ascending: false }),
      sb.from('transactions').select('user_id, status'),
    ]);
    if (profilesRes.error) throw new Error(profilesRes.error.message);
    if (txRes.error) throw new Error(txRes.error.message);

    const txRows = txRes.data ?? [];
    let items: MemberListItem[] = (profilesRes.data ?? []).map((p) => {
      const profile = mapProfile(p as Record<string, unknown>);
      const userTxs = txRows.filter((t) => Number(t.user_id) === profile.id);
      return {
        ...profile,
        activeLoansCount: userTxs.filter(
          (t) => t.status === 'borrowed' || t.status === 'pending'
        ).length,
        totalTransactionsCount: userTxs.length,
      };
    });

    const search = params.search?.trim().toLowerCase();
    if (search) {
      items = items.filter(
        (m) =>
          m.full_name.toLowerCase().includes(search) ||
          m.email.toLowerCase().includes(search) ||
          (m.student_number ?? '').toLowerCase().includes(search)
      );
    }
    if (params.role && params.role !== 'all') {
      items = items.filter((m) => m.role === params.role);
    }

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 10));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return { data: paged, total, page, pageSize, totalPages };
  }

  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.role && params.role !== 'all') query.set('role', params.role);
  query.set('page', String(Math.max(1, params.page ?? 1)));
  query.set('pageSize', String(Math.max(1, Math.min(50, params.pageSize ?? 10))));

  return apiRequest<PaginatedResult<MemberListItem>>(
    `/api/members?${query.toString()}`
  );
}

export async function listAllStudents(): Promise<Profile[]> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .eq('is_active', true)
      .order('full_name');
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapProfile(r as Record<string, unknown>));
  }

  const res = await apiRequest<{ data: Profile[] }>('/api/members/all');
  return res.data;
}

export async function getMemberWithHistory(userId: number): Promise<{
  profile: Profile;
  transactions: TransactionWithRelations[];
}> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const [profRes, txRes] = await Promise.all([
      sb.from('profiles').select('*').eq('id', userId).single(),
      getMyTransactions(userId, { pageSize: 50 }),
    ]);
    if (profRes.error) throw new Error(profRes.error.message);
    return {
      profile: mapProfile(profRes.data as Record<string, unknown>),
      transactions: txRes.data,
    };
  }

  return apiRequest<{
    profile: Profile;
    transactions: TransactionWithRelations[];
  }>(`/api/members/${userId}/history`);
}

export async function createMember(params: {
  fullName: string;
  studentNumber?: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<Profile> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('profiles')
      .insert({
        full_name: params.fullName.trim(),
        student_number: params.studentNumber?.trim() || null,
        email: params.email.trim().toLowerCase(),
        role: params.role,
        is_active: true,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapProfile(data as Record<string, unknown>);
  }

  const res = await apiRequest<{ data: Profile }>('/api/members', {
    method: 'POST',
    body: JSON.stringify({
      fullName: params.fullName.trim(),
      studentNumber: params.studentNumber?.trim() || '',
      email: params.email.trim().toLowerCase(),
      password: params.password,
      role: params.role,
    }),
  });
  return res.data;
}

export async function updateMember(params: {
  userId: number;
  fullName: string;
  studentNumber?: string;
  role: UserRole;
  isActive: boolean;
}): Promise<Profile> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('profiles')
      .update({
        full_name: params.fullName.trim(),
        student_number: params.studentNumber?.trim() || null,
        role: params.role,
        is_active: params.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapProfile(data as Record<string, unknown>);
  }

  const res = await apiRequest<{ data: Profile }>(
    `/api/members/${params.userId}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        fullName: params.fullName.trim(),
        studentNumber: params.studentNumber?.trim() || '',
        role: params.role,
        isActive: params.isActive,
      }),
    }
  );
  return res.data;
}

export async function deleteMember(userId: number): Promise<void> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('profiles').delete().eq('id', userId);
    if (error) throw new Error(error.message);
    return;
  }

  await apiRequest<{ ok: boolean }>(`/api/members/${userId}`, {
    method: 'DELETE',
  });
}

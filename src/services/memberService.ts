import { apiRequest } from '../lib/api';
import type {
  MemberListItem,
  PaginatedResult,
  Profile,
  TransactionWithRelations,
  UserRole,
} from '../types/database';

export async function listMembers(params: {
  search?: string;
  role?: 'all' | UserRole;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResult<MemberListItem>> {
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
  const res = await apiRequest<{ data: Profile[] }>('/api/members/all');
  return res.data;
}

export async function getMemberWithHistory(userId: number): Promise<{
  profile: Profile;
  transactions: TransactionWithRelations[];
}> {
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
  await apiRequest<{ ok: boolean }>(`/api/members/${userId}`, {
    method: 'DELETE',
  });
}

import { apiRequest } from '../lib/api';
import type { Profile } from '../types/database';

export async function fetchCurrentProfile(): Promise<Profile | null> {
  const data = await apiRequest<{ profile: Profile | null }>('/api/auth/me');
  return data.profile;
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<Profile> {
  const data = await apiRequest<{ profile: Profile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  return data.profile;
}

export async function registerStudentAccount(params: {
  fullName: string;
  studentNumber?: string;
  email: string;
  password: string;
}): Promise<Profile> {
  const data = await apiRequest<{ profile: Profile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: params.fullName.trim(),
      studentNumber: params.studentNumber?.trim() || '',
      email: params.email.trim().toLowerCase(),
      password: params.password,
    }),
  });
  return data.profile;
}

export async function logoutCurrentSession(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function updateOwnProfile(params: {
  fullName: string;
  studentNumber?: string;
}): Promise<Profile> {
  const data = await apiRequest<{ profile: Profile }>('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({
      fullName: params.fullName.trim(),
      studentNumber: params.studentNumber?.trim() || '',
    }),
  });
  return data.profile;
}

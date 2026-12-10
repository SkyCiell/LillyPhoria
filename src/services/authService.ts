import { apiRequest } from '../lib/api';
import { getSupabaseClient, isSupabaseMode } from '../lib/supabase';
import type { Profile } from '../types/database';

function mapSupabaseProfile(row: Record<string, unknown>): Profile {
  return {
    id: Number(row.id),
    full_name: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    student_number: row.student_number ? String(row.student_number) : null,
    role: row.role === 'admin' ? 'admin' : 'student',
    is_active: Boolean(row.is_active ?? true),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function fetchCurrentProfile(): Promise<Profile | null> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return null;

    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const mapped = mapSupabaseProfile(data);
    return mapped.is_active ? mapped : null;
  }

  const data = await apiRequest<{ profile: Profile | null }>('/api/auth/me');
  return data.profile;
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<Profile> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Unable to sign in.');

    const profile = await fetchCurrentProfile();
    if (!profile) {
      await sb.auth.signOut();
      throw new Error('Account profile not found or inactive.');
    }
    return profile;
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.auth.signUp({
      email: params.email.trim().toLowerCase(),
      password: params.password,
      options: {
        data: {
          full_name: params.fullName.trim(),
          student_number: params.studentNumber?.trim() || null,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) {
      throw new Error('Registration succeeded, please check your email to confirm.');
    }

    // Wait briefly for handle_new_user trigger if needed
    const profile = await fetchCurrentProfile();
    if (profile) return profile;

    return {
      id: 0,
      full_name: params.fullName.trim(),
      email: params.email.trim().toLowerCase(),
      student_number: params.studentNumber?.trim() || null,
      role: 'student',
      is_active: true,
      created_at: new Date().toISOString(),
    };
  }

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
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const { error } = await sb.auth.signOut();
    if (error) throw new Error(error.message);
    return;
  }

  await apiRequest<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function updateOwnProfile(params: {
  fullName: string;
  studentNumber?: string;
}): Promise<Profile> {
  if (isSupabaseMode) {
    const sb = getSupabaseClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) throw new Error('Authentication required.');

    const { data, error } = await sb
      .from('profiles')
      .update({
        full_name: params.fullName.trim(),
        student_number: params.studentNumber?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('auth_user_id', user.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapSupabaseProfile(data);
  }

  const data = await apiRequest<{ profile: Profile }>('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({
      fullName: params.fullName.trim(),
      studentNumber: params.studentNumber?.trim() || '',
    }),
  });
  return data.profile;
}

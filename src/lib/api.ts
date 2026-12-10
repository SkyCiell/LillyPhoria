import { getSupabaseClient, isSupabaseMode } from './supabase';

export function getErrorMessage(
  error: unknown,
  fallback = 'An unexpected error occurred.'
): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (!isFormData && !headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errMsg =
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed with status ${response.status}.`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

export interface HealthCheckResponse {
  ok: boolean;
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  message: string;
}

export async function checkBackendHealth(): Promise<HealthCheckResponse> {
  if (isSupabaseMode) {
    try {
      const sb = getSupabaseClient();
      const { error } = await sb.from('book_types').select('id').limit(1);
      if (error) {
        return {
          ok: false,
          configured: true,
          connected: true,
          schemaReady: false,
          message:
            'Supabase connected, but database schema is not initialized yet. Run database/supabase_schema.sql in your Supabase SQL Editor.',
        };
      }
      return {
        ok: true,
        configured: true,
        connected: true,
        schemaReady: true,
        message: 'Connected to Supabase backend.',
      };
    } catch {
      return {
        ok: false,
        configured: true,
        connected: false,
        schemaReady: false,
        message: 'Could not connect to Supabase.',
      };
    }
  }

  try {
    const response = await fetch('/api/health', { credentials: 'include' });
    const data = (await response.json()) as Partial<HealthCheckResponse>;
    return {
      ok: Boolean(data.ok),
      configured: Boolean(data.configured),
      connected: Boolean(data.connected),
      schemaReady: Boolean(data.schemaReady),
      message:
        typeof data.message === 'string'
          ? data.message
          : 'Backend health check completed.',
    };
  } catch {
    return {
      ok: false,
      configured: false,
      connected: false,
      schemaReady: false,
      message:
        'Could not reach the Express API server. Run `npm run dev` to start both the backend and frontend.',
    };
  }
}

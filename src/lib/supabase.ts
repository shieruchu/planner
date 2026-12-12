import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * Cloud mode is optional: a build without Supabase env stays a working guest
 * planner, while CI can fail the deploy when cloud configuration is expected.
 */
export const isCloudConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

/** Current app URL without query/hash, used as the OAuth redirect target. */
export function appBaseUrl(): string {
  const path = window.location.pathname.replace(/index\.html$/, '');
  return `${window.location.origin}${path}`;
}

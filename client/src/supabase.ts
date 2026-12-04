import { createClient, SupabaseClient } from '@supabase/supabase-js';

const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};
const rawSupabaseUrl = (metaEnv.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (metaEnv.VITE_SUPABASE_ANON_KEY || metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

// If the site is served over HTTPS but Supabase origin is still HTTP, route via Cloudflare Worker proxy (/supabase-proxy)
const resolvedSupabaseUrl = (() => {
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    rawSupabaseUrl.startsWith('http://')
  ) {
    return `${window.location.origin}/supabase-proxy`;
  }
  return rawSupabaseUrl;
})();

/**
 * Returns true if Supabase Self-Hosted environment variables are properly configured.
 */
export const isSupabaseConfigured = (): boolean => {
  return (
    typeof rawSupabaseUrl === 'string' &&
    rawSupabaseUrl.length > 0 &&
    typeof supabaseAnonKey === 'string' &&
    supabaseAnonKey.length > 0 &&
    (rawSupabaseUrl.startsWith('http://') || rawSupabaseUrl.startsWith('https://'))
  );
};

let cachedClient: SupabaseClient | null = null;

/**
 * Singleton getter for Supabase Client instance.
 */
export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    try {
      cachedClient = createClient(resolvedSupabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true
        }
      });
    } catch (err) {
      console.error('Failed to initialize Supabase client:', err);
      return null;
    }
  }
  return cachedClient;
};

export const supabase = isSupabaseConfigured() ? getSupabaseClient() : null;

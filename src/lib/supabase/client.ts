import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnv, isSupabaseConfigured } from '@/lib/env';

export function createClient() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Running in Local Demo Mode.');
  }
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey);
}

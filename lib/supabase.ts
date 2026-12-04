import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-side Supabase connection.
 *
 * The service role key is intentionally not exposed to the browser. When the
 * environment variables are missing the site keeps using the local JSON store,
 * so the studio can run offline or before Supabase is set up.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
// Only the server-side service role key is used. Never fall back to the public
// anon key: if RLS were ever relaxed, that key would expose customer data.
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (url && !key) {
  console.error(
    '[supabase] NEXT_PUBLIC_SUPABASE_URL is set but SUPABASE_SERVICE_ROLE_KEY is missing. Using the local JSON store instead.'
  );
}

export const ORDERS_TABLE = 'kaagaz_orders';
export const USERS_TABLE = 'kaagaz_users';

let cached: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(url && key);
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cached) {
    cached = createClient(url as string, key as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}

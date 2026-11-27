import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example)');
}

let browserClient: SupabaseClient | null = null;

/** Browser client with a persisted auth session (merchant login). */
export function getSupabaseBrowser(): SupabaseClient {
  if (browserClient) return browserClient;
  browserClient = createBrowserClient(url!, anonKey!);
  return browserClient;
}

/**
 * Public / server reads (packages, categories). No session — catalog policies allow anon.
 * Prefer getSupabaseBrowser() for any authenticated RPC.
 */
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

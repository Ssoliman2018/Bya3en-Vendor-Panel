import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example)');
}

/** Anon client: the vendor panel has no auth yet, so writes go through security-definer RPCs only. */
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: false },
});

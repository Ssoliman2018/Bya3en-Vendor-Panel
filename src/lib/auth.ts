import { getSupabaseBrowser } from '@/lib/supabase';

export async function getSession() {
  const { data } = await getSupabaseBrowser().auth.getSession();
  return data.session;
}

/** Sign in if the account exists; otherwise sign up. Avoids burning email quota on retries. */
export async function ensureMerchantAuth(email: string, password: string) {
  const client = getSupabaseBrowser();
  const normalized = email.trim().toLowerCase();

  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email: normalized,
    password,
  });
  if (!signInError && signedIn.session) {
    return signedIn.session;
  }

  const { data: signedUp, error: signUpError } = await client.auth.signUp({
    email: normalized,
    password,
  });
  if (!signUpError && signedUp.session) {
    return signedUp.session;
  }

  if (signUpError) {
    const code = 'code' in signUpError ? String(signUpError.code) : '';
    if (code === 'over_email_send_rate_limit' || /rate limit/i.test(signUpError.message)) {
      throw new Error('email_rate_limit');
    }
    throw signUpError;
  }

  // Signup without a session usually means email confirmation is still required.
  if (signInError) throw signInError;
  throw new Error('email_unconfirmed');
}

export async function signInMerchant(email: string, password: string) {
  const { data, error } = await getSupabaseBrowser().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  if (!data.session) throw new Error('email_unconfirmed');
  return data.session;
}

export async function signOutMerchant() {
  await getSupabaseBrowser().auth.signOut();
}

/** Resolve the merchant id for the current auth user (null if not linked yet). */
export async function fetchCurrentMerchantId(): Promise<string | null> {
  const { data, error } = await getSupabaseBrowser().rpc('current_merchant_id');
  if (error) throw error;
  return (data as string | null) ?? null;
}

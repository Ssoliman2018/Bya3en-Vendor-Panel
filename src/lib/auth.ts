import { getSupabaseBrowser } from '@/lib/supabase';

export async function getSession() {
  const { data } = await getSupabaseBrowser().auth.getSession();
  return data.session;
}

/** Sign up (or sign in if the email already exists) so register_merchant can see auth.uid(). */
export async function ensureMerchantAuth(email: string, password: string) {
  const client = getSupabaseBrowser();
  const normalized = email.trim().toLowerCase();

  const { data: signedUp, error: signUpError } = await client.auth.signUp({
    email: normalized,
    password,
  });

  if (!signUpError && signedUp.session) {
    return signedUp.session;
  }

  // Already registered, or project requires email confirmation after signUp.
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email: normalized,
    password,
  });
  if (signInError) {
    if (signUpError && !/already|registered|exists/i.test(signUpError.message)) {
      throw signUpError;
    }
    throw signInError;
  }
  if (!signedIn.session) {
    throw new Error('email_unconfirmed');
  }
  return signedIn.session;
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

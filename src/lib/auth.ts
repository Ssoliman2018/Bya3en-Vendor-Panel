import { getSupabaseBrowser } from '@/lib/supabase';

export async function getSession() {
  const { data } = await getSupabaseBrowser().auth.getSession();
  return data.session;
}

/** After the confirmation link, Supabase sends the merchant back to the wizard. */
function confirmRedirect() {
  return typeof window === 'undefined' ? undefined : `${window.location.origin}/onboarding`;
}

function errorCode(error: unknown) {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
}

function rateLimited(error: { message: string }) {
  return errorCode(error) === 'over_email_send_rate_limit' || /rate limit/i.test(error.message);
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
  // Account exists with the right password but the email is not confirmed yet:
  // don't sign up again (that would send another email).
  if (errorCode(signInError) === 'email_not_confirmed') {
    throw new Error('email_unconfirmed');
  }

  const { data: signedUp, error: signUpError } = await client.auth.signUp({
    email: normalized,
    password,
    options: { emailRedirectTo: confirmRedirect() },
  });
  if (!signUpError && signedUp.session) {
    return signedUp.session;
  }

  if (signUpError) {
    if (rateLimited(signUpError)) throw new Error('email_rate_limit');
    throw signUpError;
  }

  // With confirmations on, signing up an email that already has a confirmed
  // account returns a user with no identities: the password was just wrong.
  if (signedUp.user && (signedUp.user.identities?.length ?? 0) === 0) {
    throw signInError ?? new Error('Invalid login credentials');
  }

    // Signed up, no session yet: the confirmation email is on its way.
  throw new Error('email_unconfirmed');
}

/** Send the signup confirmation link again. */
export async function resendConfirmation(email: string) {
  const { error } = await getSupabaseBrowser().auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: confirmRedirect() },
  });
  if (error) {
    if (rateLimited(error)) throw new Error('email_rate_limit');
    throw error;
  }
}

export async function signInMerchant(email: string, password: string) {
  const { data, error } = await getSupabaseBrowser().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    if (errorCode(error) === 'email_not_confirmed') throw new Error('email_unconfirmed');
    throw error;
  }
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

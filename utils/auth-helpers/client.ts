'use client';

import { createClient } from '@/utils/supabase/client';
import { type Provider } from '@supabase/supabase-js';
import { getURL } from '@/utils/helpers';
import { redirectToPath } from './server';
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

export const CSRF_COOKIE_NAME = 'csrf_token';
export const CSRF_FORM_FIELD = 'csrf_token';

export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join(
    ''
  );
}

export function setCSRFCookie(token: string): void {
  document.cookie = `${CSRF_COOKIE_NAME}=${token}; Path=/; SameSite=Strict; Secure`;
}

export function getCSRFCookie(): string | null {
  const match = document.cookie.match(
    new RegExp(`(^| )${CSRF_COOKIE_NAME}=([^;]+)`)
  );
  return match ? match[2] : null;
}

export async function handleRequest(
  e: React.FormEvent<HTMLFormElement>,
  requestFunc: (formData: FormData) => Promise<string>,
  router: AppRouterInstance | null = null
): Promise<boolean | void> {
  e.preventDefault();

  const formData = new FormData(e.currentTarget);

  let csrfToken = getCSRFCookie();
  if (!csrfToken) {
    csrfToken = generateCSRFToken();
    setCSRFCookie(csrfToken);
  }
  formData.append(CSRF_FORM_FIELD, csrfToken);

  const redirectUrl: string = await requestFunc(formData);

  if (router) {
    return router.push(redirectUrl);
  } else {
    return await redirectToPath(redirectUrl);
  }
}

export async function signInWithOAuth(e: React.FormEvent<HTMLFormElement>) {
  // Prevent default form submission refresh
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  const provider = String(formData.get('provider')).trim() as Provider;

  // Create client-side supabase client and call signInWithOAuth
  const supabase = createClient();
  const redirectURL = getURL('/auth/callback');
  await supabase.auth.signInWithOAuth({
    provider: provider,
    options: {
      redirectTo: redirectURL
    }
  });
}

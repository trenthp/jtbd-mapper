/** Where to land after sign-in when no (usable) callbackUrl is given. */
export const DEFAULT_AFTER_SIGN_IN = '/projects'

/**
 * Accept only same-site paths ("/projects/abc"), never absolute or
 * protocol-relative URLs, and never the sign-in page itself.
 */
export function safeCallbackUrl(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_AFTER_SIGN_IN
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return DEFAULT_AFTER_SIGN_IN
  if (raw === '/signin' || raw.startsWith('/signin/') || raw.startsWith('/signin?')) return DEFAULT_AFTER_SIGN_IN
  return raw
}

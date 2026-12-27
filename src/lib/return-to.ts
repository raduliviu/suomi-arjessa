/** A safe address inside the app to go to after signing in. Anything else becomes Today. */
export function returnTo(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/today'
  const here = 'http://app.invalid'
  const url = URL.parse(value, here)
  if (!url || url.origin !== here || url.pathname.startsWith('//') || url.pathname === '/sign-in') return '/today'
  return url.pathname + url.search
}

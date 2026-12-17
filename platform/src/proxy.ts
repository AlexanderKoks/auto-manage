import { NextResponse, type NextRequest } from 'next/server'

const PREFIXED = ['es', 'ru']

/**
 * Locale routing without a framework plugin:
 *   /            -> internally /en
 *   /es/...      -> served as is
 *   /en/...      -> 301 to the unprefixed URL (one canonical URL per page)
 * Admin, API, Next internals and files with an extension are untouched.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const first = pathname.split('/')[1]

  if (first === 'en') {
    const url = req.nextUrl.clone()
    url.pathname = pathname.replace(/^\/en/, '') || '/'
    return NextResponse.redirect(url, 301)
  }
  // x-locale lets the 404 page (which gets no params) speak the visitor's language
  const headers = new Headers(req.headers)
  if (PREFIXED.includes(first)) {
    headers.set('x-locale', first)
    return NextResponse.next({ request: { headers } })
  }

  headers.set('x-locale', 'en')
  const url = req.nextUrl.clone()
  url.pathname = `/en${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url, { request: { headers } })
}

export const config = {
  matcher: ['/((?!admin|api|_next|.*\\..*).*)'],
}

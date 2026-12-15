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
  if (PREFIXED.includes(first)) return NextResponse.next()

  const url = req.nextUrl.clone()
  url.pathname = `/en${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!admin|api|_next|.*\\..*).*)'],
}

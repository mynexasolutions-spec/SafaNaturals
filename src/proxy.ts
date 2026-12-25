import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_COOKIE, readAdminToken } from '@/lib/adminSession'
import { signToken, verifyToken } from '@/lib/jwt'
import { PREVIEW_HEADER, PREVIEW_PARAM } from '@/lib/previewShared'

/**
 * First gate only: it checks the signature of the session cookie. Pages and actions check the account
 * itself in the database (see lib/adminAuth.ts and lib/userAuth.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  const isAdmin = Boolean(readAdminToken(request.cookies.get(ADMIN_COOKIE)?.value))

  // The preview header is signed here, so one sent by a visitor is worthless even if it gets through
  const headers = new Headers(request.headers)
  headers.delete(PREVIEW_HEADER)
  const previewId = searchParams.get(PREVIEW_PARAM)
  const isPreview = isAdmin && !!previewId && /^[\w-]{8,64}$/.test(previewId)
  if (isPreview) headers.set(PREVIEW_HEADER, signToken('preview', { id: previewId }, 60))

  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !isAdmin) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  if (pathname.startsWith('/account') && !isPreview && !verifyToken('customer', request.cookies.get('user_session')?.value)) {
    const login = new URL('/login', request.url)
    login.searchParams.set('redirect', pathname)
    return NextResponse.redirect(login)
  }

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const REFRESH_COOKIE = 'rms_refresh';

// Routes that require authentication
const PROTECTED_ADMIN_ROUTES = ['/dashboard', '/properties', '/tenants', '/leases'];
const PROTECTED_PORTAL_ROUTES = ['/my-dashboard', '/my-payments'];
const AUTH_ROUTES = ['/login', '/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasRefreshCookie = request.cookies.has(REFRESH_COOKIE);

  // Redirect authenticated users away from auth screens
  if (AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    if (hasRefreshCookie) {
      return NextResponse.redirect(new URL('/my-dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Guard protected routes — redirect to login if no session cookie
  const isProtected = [
    ...PROTECTED_ADMIN_ROUTES,
    ...PROTECTED_PORTAL_ROUTES,
  ].some((r) => pathname.startsWith(r));

  if (isProtected && !hasRefreshCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

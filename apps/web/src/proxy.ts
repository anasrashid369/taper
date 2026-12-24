import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Cheap optimistic check: no session cookie means straight to /login.
 * Real authorisation happens on the server in requireUser(), never here.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/today/:path*', '/train/:path*', '/food/:path*', '/coach/:path*', '/progress/:path*', '/plan/:path*', '/settings/:path*', '/onboarding/:path*'],
};

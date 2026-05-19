import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const COOKIE_NAME = 'hvac_session';

function getSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET || '');
}

async function isAuthenticated(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, getSecret());
    return true;
  } catch (e) {
    return false;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const authed = await isAuthenticated(request);

  const isAuthPage = pathname === '/login' || pathname === '/register';

  // משתמש מחובר שמנסה להגיע לעמודי התחברות -> מפנים לדף הראשי
  if (isAuthPage && authed) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // משתמש לא מחובר שמנסה להגיע לדף הראשי -> מפנים להתחברות
  if (!isAuthPage && !authed) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

// מריצים את ה-middleware רק על עמודים (לא על API, סטטיים, וכו')
export const config = {
  matcher: ['/', '/login', '/register'],
};

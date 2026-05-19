import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const COOKIE_NAME = 'hvac_session';
const SESSION_DAYS = 30;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(secret);
}

// ===== סיסמאות =====
export async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

// ===== JWT =====
export async function createToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getSecret());
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch (e) {
    return null;
  }
}

// ===== Cookies =====
export async function setSessionCookie(token) {
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie() {
  cookies().set(COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
}

// מחזיר את המשתמש המחובר מתוך ה-cookie (לשימוש ב-API routes ו-server components)
// כברירת מחדל - נתונים בסיסיים מה-JWT (מהיר). עם options.full=true - שולף מהמסד כולל isAdmin.
export async function getCurrentUser(options = {}) {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload || !payload.userId) return null;

  if (options.full) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, name: true, isAdmin: true, createdAt: true },
      });
      return dbUser;
    } catch (e) {
      return null;
    }
  }

  return { id: payload.userId, email: payload.email, name: payload.name || null };
}

// דורש שהמשתמש המחובר יהיה אדמין. מחזיר null אם לא - להשתמש ב-API routes של ניהול.
export async function requireAdmin() {
  const user = await getCurrentUser({ full: true });
  if (!user || !user.isAdmin) return null;
  return user;
}

export { COOKIE_NAME };

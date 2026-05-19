import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, createToken, setSessionCookie } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const name = (body.name || '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'כתובת אימייל לא תקינה' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'כתובת האימייל כבר רשומה במערכת' }, { status: 409 });
    }

    const hashed = await hashPassword(password);

    // המשתמש הראשון במערכת מקבל אוטומטית הרשאות אדמין
    const userCount = await prisma.user.count();
    const isAdmin = userCount === 0;

    const user = await prisma.user.create({
      data: { email, password: hashed, name: name || null, isAdmin },
    });

    const token = await createToken({ userId: user.id, email: user.email, name: user.name });
    await setSessionCookie(token);

    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, isAdmin: user.isAdmin },
    });
  } catch (e) {
    console.error('register error:', e);
    return NextResponse.json(
      { error: 'שגיאת שרת. ודא שמסד הנתונים מחובר ושהרצת את המיגרציות.' },
      { status: 500 }
    );
  }
}

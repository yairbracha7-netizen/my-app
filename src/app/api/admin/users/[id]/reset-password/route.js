import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, hashPassword } from '@/lib/auth';

// POST /api/admin/users/[id]/reset-password - איפוס סיסמה למשתמש (אדמין בלבד)
export async function POST(request, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'אין הרשאה' }, { status: 403 });

  try {
    const { id } = params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'משתמש לא נמצא' }, { status: 404 });

    const body = await request.json();
    const newPassword = body.password || '';
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' }, { status: 400 });
    }

    const hashed = await hashPassword(newPassword);
    await prisma.user.update({ where: { id }, data: { password: hashed } });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('admin reset-password error:', e);
    return NextResponse.json({ error: 'שגיאה באיפוס הסיסמה' }, { status: 500 });
  }
}

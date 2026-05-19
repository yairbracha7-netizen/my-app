import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

// GET /api/admin/users - רשימת כל המשתמשים במערכת (אדמין בלבד)
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'אין הרשאה' }, { status: 403 });

  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true,
        _count: { select: { jobs: true, suppliers: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json({ users });
  } catch (e) {
    console.error('admin GET users error:', e);
    return NextResponse.json({ error: 'שגיאה בטעינת משתמשים' }, { status: 500 });
  }
}

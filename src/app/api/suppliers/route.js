import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// GET /api/suppliers - כל הספקים של המשתמש (כולל פריטים)
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const suppliers = await prisma.supplier.findMany({
      where: { userId: user.id },
      include: { items: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ suppliers });
  } catch (e) {
    console.error('GET suppliers error:', e);
    return NextResponse.json({ error: 'שגיאה בטעינת הספקים' }, { status: 500 });
  }
}

// POST /api/suppliers - יצירת ספק חדש
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const body = await request.json();
    const supplier = await prisma.supplier.create({
      data: {
        userId: user.id,
        name: (body.name || 'ספק חדש').trim(),
        balance: Number(body.balance) || 0,
      },
      include: { items: true },
    });
    return NextResponse.json({ supplier });
  } catch (e) {
    console.error('POST supplier error:', e);
    return NextResponse.json({ error: 'שגיאה ביצירת ספק' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// GET /api/jobs - כל העבודות של המשתמש המחובר (כולל הוצאות)
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const jobs = await prisma.job.findMany({
      where: { userId: user.id },
      include: { expenses: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ jobs });
  } catch (e) {
    console.error('GET jobs error:', e);
    return NextResponse.json({ error: 'שגיאה בטעינת העבודות' }, { status: 500 });
  }
}

// POST /api/jobs - יצירת עבודה חדשה
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const body = await request.json();
    const job = await prisma.job.create({
      data: {
        userId: user.id,
        name: (body.name || 'עבודה חדשה').trim(),
        income: Number(body.income) || 0,
        month: body.month || new Date().toISOString().slice(0, 7),
        noVat: !!body.noVat,
        startDate: body.startDate || null,
        endDate: body.endDate || null,
        startDateParts: body.startDateParts || null,
        endDateParts: body.endDateParts || null,
      },
      include: { expenses: true },
    });
    return NextResponse.json({ job });
  } catch (e) {
    console.error('POST job error:', e);
    return NextResponse.json({ error: 'שגיאה ביצירת עבודה' }, { status: 500 });
  }
}

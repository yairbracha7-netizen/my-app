import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// POST /api/expenses - הוספת הוצאה לעבודה
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const body = await request.json();
    const jobId = body.jobId;
    if (!jobId) return NextResponse.json({ error: 'חסר מזהה עבודה' }, { status: 400 });

    // ודא שהעבודה שייכת למשתמש
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.userId !== user.id) {
      return NextResponse.json({ error: 'עבודה לא נמצאה' }, { status: 404 });
    }

    const expense = await prisma.expense.create({
      data: {
        jobId,
        name: (body.name || 'הוצאה').trim(),
        type: body.type === 'per-meter' ? 'per-meter' : 'fixed',
        amount: Number(body.amount) || 0,
        pricePerMeter: Number(body.pricePerMeter) || 0,
        meters: Number(body.meters) || 0,
      },
    });
    return NextResponse.json({ expense });
  } catch (e) {
    console.error('POST expense error:', e);
    return NextResponse.json({ error: 'שגיאה בהוספת הוצאה' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// PATCH /api/jobs/[id] - עדכון עבודה
export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await prisma.job.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'עבודה לא נמצאה' }, { status: 404 });
    }

    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim() || 'עבודה ללא שם';
    if (body.income !== undefined) data.income = Number(body.income) || 0;
    if (body.month !== undefined) data.month = body.month;
    if (body.noVat !== undefined) data.noVat = !!body.noVat;
    if (body.startDate !== undefined) data.startDate = body.startDate || null;
    if (body.endDate !== undefined) data.endDate = body.endDate || null;
    if (body.startDateParts !== undefined) data.startDateParts = body.startDateParts;
    if (body.endDateParts !== undefined) data.endDateParts = body.endDateParts;

    const job = await prisma.job.update({
      where: { id },
      data,
      include: { expenses: { orderBy: { createdAt: 'asc' } } },
    });
    return NextResponse.json({ job });
  } catch (e) {
    console.error('PATCH job error:', e);
    return NextResponse.json({ error: 'שגיאה בעדכון העבודה' }, { status: 500 });
  }
}

// DELETE /api/jobs/[id] - מחיקת עבודה
export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await prisma.job.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'עבודה לא נמצאה' }, { status: 404 });
    }
    await prisma.job.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('DELETE job error:', e);
    return NextResponse.json({ error: 'שגיאה במחיקת העבודה' }, { status: 500 });
  }
}

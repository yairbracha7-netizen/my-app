import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

async function getOwnedExpense(id, userId) {
  const expense = await prisma.expense.findUnique({
    where: { id },
    include: { job: true },
  });
  if (!expense || expense.job.userId !== userId) return null;
  return expense;
}

// PATCH /api/expenses/[id] - עדכון הוצאה
export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await getOwnedExpense(id, user.id);
    if (!existing) return NextResponse.json({ error: 'הוצאה לא נמצאה' }, { status: 404 });

    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim() || 'הוצאה';
    if (body.type !== undefined) data.type = body.type === 'per-meter' ? 'per-meter' : 'fixed';
    if (body.amount !== undefined) data.amount = Number(body.amount) || 0;
    if (body.pricePerMeter !== undefined) data.pricePerMeter = Number(body.pricePerMeter) || 0;
    if (body.meters !== undefined) data.meters = Number(body.meters) || 0;

    const expense = await prisma.expense.update({ where: { id }, data });
    return NextResponse.json({ expense });
  } catch (e) {
    console.error('PATCH expense error:', e);
    return NextResponse.json({ error: 'שגיאה בעדכון ההוצאה' }, { status: 500 });
  }
}

// DELETE /api/expenses/[id] - מחיקת הוצאה
export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await getOwnedExpense(id, user.id);
    if (!existing) return NextResponse.json({ error: 'הוצאה לא נמצאה' }, { status: 404 });

    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('DELETE expense error:', e);
    return NextResponse.json({ error: 'שגיאה במחיקת ההוצאה' }, { status: 500 });
  }
}

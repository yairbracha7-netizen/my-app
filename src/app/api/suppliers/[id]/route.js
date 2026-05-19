import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// PATCH /api/suppliers/[id] - עדכון ספק (שם / יתרה)
export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'ספק לא נמצא' }, { status: 404 });
    }

    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim() || 'ספק ללא שם';
    if (body.balance !== undefined) data.balance = Number(body.balance) || 0;

    const supplier = await prisma.supplier.update({
      where: { id },
      data,
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });
    return NextResponse.json({ supplier });
  } catch (e) {
    console.error('PATCH supplier error:', e);
    return NextResponse.json({ error: 'שגיאה בעדכון הספק' }, { status: 500 });
  }
}

// DELETE /api/suppliers/[id] - מחיקת ספק
export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'ספק לא נמצא' }, { status: 404 });
    }
    await prisma.supplier.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('DELETE supplier error:', e);
    return NextResponse.json({ error: 'שגיאה במחיקת הספק' }, { status: 500 });
  }
}

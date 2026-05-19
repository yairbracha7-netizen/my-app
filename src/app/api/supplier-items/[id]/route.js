import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

async function getOwnedItem(id, userId) {
  const item = await prisma.supplierItem.findUnique({
    where: { id },
    include: { supplier: true },
  });
  if (!item || item.supplier.userId !== userId) return null;
  return item;
}

// PATCH /api/supplier-items/[id] - עדכון פריט במחירון
export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await getOwnedItem(id, user.id);
    if (!existing) return NextResponse.json({ error: 'פריט לא נמצא' }, { status: 404 });

    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim() || 'פריט';
    if (body.price !== undefined) data.price = Number(body.price) || 0;

    const item = await prisma.supplierItem.update({ where: { id }, data });
    return NextResponse.json({ item });
  } catch (e) {
    console.error('PATCH supplier-item error:', e);
    return NextResponse.json({ error: 'שגיאה בעדכון הפריט' }, { status: 500 });
  }
}

// DELETE /api/supplier-items/[id] - מחיקת פריט
export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const { id } = params;
    const existing = await getOwnedItem(id, user.id);
    if (!existing) return NextResponse.json({ error: 'פריט לא נמצא' }, { status: 404 });

    await prisma.supplierItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('DELETE supplier-item error:', e);
    return NextResponse.json({ error: 'שגיאה במחיקת הפריט' }, { status: 500 });
  }
}

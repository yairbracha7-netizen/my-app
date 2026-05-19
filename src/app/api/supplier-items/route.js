import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// POST /api/supplier-items - הוספת פריט למחירון של ספק
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'לא מחובר' }, { status: 401 });

  try {
    const body = await request.json();
    const supplierId = body.supplierId;
    if (!supplierId) return NextResponse.json({ error: 'חסר מזהה ספק' }, { status: 400 });

    const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier || supplier.userId !== user.id) {
      return NextResponse.json({ error: 'ספק לא נמצא' }, { status: 404 });
    }

    const item = await prisma.supplierItem.create({
      data: {
        supplierId,
        name: (body.name || 'פריט').trim(),
        price: Number(body.price) || 0,
      },
    });
    return NextResponse.json({ item });
  } catch (e) {
    console.error('POST supplier-item error:', e);
    return NextResponse.json({ error: 'שגיאה בהוספת פריט' }, { status: 500 });
  }
}

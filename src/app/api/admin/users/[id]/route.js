import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

// PATCH /api/admin/users/[id] - עדכון משתמש (שם / הרשאת אדמין)
export async function PATCH(request, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'אין הרשאה' }, { status: 403 });

  try {
    const { id } = params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'משתמש לא נמצא' }, { status: 404 });

    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = String(body.name || '').trim() || null;
    if (body.isAdmin !== undefined) {
      // אסור לאדמין להוריד את ההרשאה של עצמו (כדי לא להישאר בלי אדמין)
      if (target.id === admin.id && !body.isAdmin) {
        return NextResponse.json(
          { error: 'אי אפשר להסיר את הרשאת האדמין מעצמך' },
          { status: 400 }
        );
      }
      data.isAdmin = !!body.isAdmin;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true,
        _count: { select: { jobs: true, suppliers: true } },
      },
    });
    return NextResponse.json({ user: updated });
  } catch (e) {
    console.error('admin PATCH user error:', e);
    return NextResponse.json({ error: 'שגיאה בעדכון המשתמש' }, { status: 500 });
  }
}

// DELETE /api/admin/users/[id] - מחיקת משתמש (וכל הנתונים שלו)
export async function DELETE(request, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'אין הרשאה' }, { status: 403 });

  try {
    const { id } = params;
    if (id === admin.id) {
      return NextResponse.json({ error: 'אי אפשר למחוק את עצמך' }, { status: 400 });
    }
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'משתמש לא נמצא' }, { status: 404 });

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('admin DELETE user error:', e);
    return NextResponse.json({ error: 'שגיאה במחיקת המשתמש' }, { status: 500 });
  }
}

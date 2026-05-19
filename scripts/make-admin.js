// סקריפט לקידום משתמש להרשאת אדמין.
// שימוש:  node scripts/make-admin.js email@example.com
// או להסרת הרשאה:  node scripts/make-admin.js email@example.com --remove

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const args = process.argv.slice(2);
  const email = (args.find((a) => !a.startsWith('--')) || '').trim().toLowerCase();
  const remove = args.includes('--remove');

  if (!email) {
    console.error('שימוש: node scripts/make-admin.js email@example.com [--remove]');
    process.exit(1);
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.error(`❌ משתמש לא נמצא: ${email}`);
      process.exit(1);
    }

    const updated = await prisma.user.update({
      where: { email },
      data: { isAdmin: !remove },
      select: { id: true, email: true, name: true, isAdmin: true },
    });

    if (remove) {
      console.log(`✅ הוסרה הרשאת אדמין מ-${updated.email}`);
    } else {
      console.log(`✅ ${updated.email} (${updated.name || ''}) הוא עכשיו אדמין`);
    }
  } catch (e) {
    console.error('שגיאה:', e.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();

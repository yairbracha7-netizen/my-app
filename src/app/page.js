import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import AppClient from '@/components/AppClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser({ full: true });
  if (!user) {
    redirect('/login');
  }
  return <AppClient user={user} />;
}

import { Suspense } from 'react';
import { cards, finds, today } from '@/lib/play';
import { Home } from './home';

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };
export default async function Page() {
  const [all, day, facts] = await Promise.all([cards(), today(), finds()]);
  return <Suspense><Home all={all} day={day} finds={facts} /></Suspense>;
}

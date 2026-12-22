import { Suspense } from 'react';
import { cards } from '@/lib/play';
import { Home } from './home';

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };
export default async function Page() {
  return <Suspense><Home all={await cards()} /></Suspense>;
}

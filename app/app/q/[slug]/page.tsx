import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cards, quiz } from '@/lib/play';
import { Play } from './play';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await quiz((await params).slug);
  if (!q) return {};
  const title = `${q.title}, AI 여섯 개는 뭐라고 했을까?`;
  // 거품으로 낸 기준이 퀴즈마다 달라서, 가장 작은 거품을 말한 AI 수로 적는다
  const least = ['두', '세', '네', '다섯', '여섯'][Math.min(...q.bubbles.map((b) => b.n)) - 2];
  const description = `“${q.question}” AI 여섯 개에게 물었어요. ${least} 개 이상이 말한 답은 ${q.size}개예요. 몇 개나 맞힐 수 있나요?`;
  return { title, description, alternates: { canonical: `/q/${q.slug}` }, openGraph: { title, description, url: `/q/${q.slug}`, siteName: '육감퀴즈', locale: 'ko_KR', type: 'website' } };
}

export default async function Page({ params }: Props) {
  const q = await quiz((await params).slug);
  if (!q) notFound();
  const order = (await cards()).map(({ slug, title }) => ({ slug, title }));
  return <Play key={q.slug} quiz={q} order={order} />;
}

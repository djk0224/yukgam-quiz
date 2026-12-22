import { summary } from '@/lib/crowd';
import { shareCard } from '@/lib/card';
import { GAME, GAME_TITLE } from '@/lib/report';

export { size } from '@/lib/card';
export const contentType = 'image/png';
export const alt = '육감퀴즈 보고서';
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return shareCard(slug === GAME ? GAME_TITLE : (await summary(slug))?.headline ?? '보고서');
}

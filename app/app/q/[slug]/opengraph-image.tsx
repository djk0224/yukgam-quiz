import { quiz } from '@/lib/play';
import { shareCard } from '@/lib/card';

export { size } from '@/lib/card';
export const contentType = 'image/png';
export const alt = 'AI 여섯 개는 뭐라고 했을까? 육감퀴즈';
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return shareCard((await quiz((await params).slug))?.title ?? '육감퀴즈');
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { summary } from '@/lib/crowd';
import { GAME, GAME_TITLE } from '@/lib/report';
import { page as source } from '@/lib/rules';
import { week } from '@/lib/week';
import { Frame } from '../frame';
import { Game } from '../game';
import { Compare } from '../table';
import { Tools } from '../tools';
import s from '../report.module.css';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, q = slug === GAME ? null : await summary(slug), title = slug === GAME ? GAME_TITLE : q?.headline;
  if (!title) return {};
  const description = q ? `“${q.title}” ${q.players}명이 떠올린 답과 AI 여섯 개의 답을 비교했어요.` : '친구랑 할 게임을 물으면 롤이 거의 나오지 않는데, e스포츠 대회를 물으면 나와요. AI 여섯 개의 답변 72개에서 이유와 할 일을 찾았어요.';
  return { title, description, alternates: { canonical: `/reports/${slug}` }, openGraph: { title, description, url: `/reports/${slug}`, siteName: '육감퀴즈', locale: 'ko_KR', type: 'article' } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (slug === GAME) return <Game />;
  const q = await summary(slug);
  if (!q) notFound();
  return (
    <Frame>
      <Tools say={`${q.headline} (${q.players}명 응답, AI 답변 ${week(q.week)}, 출처: GenRank.com)`} />
      <section className={s.paper}>
        <p className={s.meta}>{q.title} · {q.players}명 응답</p>
        <h1>{q.headline}</h1>
        <Compare unit="답" crowd={q.crowd} />
        <p className={s.note}>육감퀴즈를 푼 사람이 AI의 답을 보기 전에 적은 답 가운데 세 명 이상 적은 것만 넣었습니다. 퀴즈를 푼 사람만 센 것이라 모든 사람의 생각은 아닙니다.</p>
        <p className={s.note}>AI의 답은 {week(q.week)}에 GenRank.com이 답변에서 뽑은 이름으로 셌습니다. 이름으로 뽑히지 않은 답은 빠졌을 수 있습니다. <a href={source(slug)}>출처: GenRank.com</a></p>
      </section>
    </Frame>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { gameCrowd, report, shelf } from '@/lib/crowd';
import { week } from '@/lib/week';
import { GAME, GAME_TITLE, OPEN } from '@/lib/report';
import { Frame } from './frame';
import s from './report.module.css';

export const dynamic = 'force-dynamic';
const title = '보고서', description = 'AI 여섯 개가 무엇을 추천하고 무엇을 빼놓는지, 육감퀴즈를 푼 사람들의 답과 함께 정리한 보고서예요.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/reports' }, openGraph: { title, description, url: '/reports', siteName: '육감퀴즈', locale: 'ko_KR', type: 'website' } };

export default async function Page() {
  const [game, { ready, soon }] = await Promise.all([gameCrowd(), shelf()]);
  return (
    <Frame back={false}>
      <div className={s.top}><h1>AI가 추천하는 것과 빼놓는 것을 정리한 보고서</h1><p>사람들이 떠올린 답은 {OPEN}명이 풀면 함께 보여 드려요</p></div>
      <Link className={s.open} href={`/reports/${GAME}`}><span>친구랑 같이 하기 좋은 PC 게임</span><b>{GAME_TITLE}</b><span>7쪽 보고서 · AI 답변 {report.answers * 2}개{game.open ? ` · ${game.total}명 응답` : ''} · {week(report.weeks.at(-1)!)}까지</span></Link>
      {ready.map((q) => <Link key={q.slug} className={s.open} href={`/reports/${q.slug}`}><span>{q.title}</span><b>{q.headline}</b><span>1쪽 요약 · {q.players}명 응답 · AI 답변 {week(q.week)}</span></Link>)}
      {soon.length > 0 && <section className={s.soon}>
        <h2>답을 모으는 중이에요</h2>
        <ul role="list">{soon.map((q) => (
          <li key={q.slug}><span className={s.q}>{q.title}</span><span className={s.meter} role="img" aria-label={`${OPEN}명 가운데 ${q.players}명`}><i style={{ width: `${(q.players / OPEN) * 100}%` }} /></span><span className={s.need}>{OPEN - q.players}명 더 풀면 열려요</span><Link className={s.play} href={`/q/${q.slug}`}>퀴즈 풀기</Link></li>
        ))}</ul>
      </section>}
      <p className={s.end}>AI 답변, <a href="https://www.genrank.com/ko-kr">출처: GenRank.com</a></p>
    </Frame>
  );
}

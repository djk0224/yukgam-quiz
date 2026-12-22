'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/lib/icon';
import type { Today as Day, Told } from '@/lib/play';
import { read, week, write } from '@/lib/record';
import { josa, page, SIX } from '@/lib/rules';
import { send, share } from '@/lib/send';

const before = (day: string) => new Date(Date.parse(day) - 86400_000).toISOString().slice(0, 10);

export function Today({ d }: { d: Day }) {
  const [told, setTold] = useState<(Told & { run: number }) | null>(null), [note, setNote] = useState(''), [sent, setSent] = useState('');
  useEffect(() => { const r = read().day; if (r?.day === d.day) setTold(r); }, [d.day]);
  const pick = async (ai: string) => {
    if (note === '확인하는 중이에요') return;
    setNote('확인하는 중이에요');
    try {
      const t = await send<Told>('/api/day', { day: d.day, pick: ai }), last = read().day;
      const now = { ...t, run: last?.day === before(d.day) ? last.run + 1 : 1 };
      write((r) => { r.day = now; }); setTold(now); setNote('');
    } catch (e) { setNote((e as Error).message); }
  };
  const right = told?.pick === told?.ai, name = josa(d.name, '을', '를');
  const text = `육감퀴즈 오늘의 한 문제\n“${d.question}” ${name} 빼놓은 AI는?\n${right ? '한 번에 맞혔어요' : '저는 못 맞혔어요'}. 누구일까요?`;
  const ask = <><p className="when">오늘의 한 문제</p><h2>{name} 빼놓은 AI는?</h2><p className="asked">“{d.question}”에 다섯 개는 말했어요</p></>;
  return (
    <section className="today" id="today" aria-label="오늘의 한 문제">
      <div>
        {/* 고른 뒤에도 판의 높이가 그대로이도록 질문을 뒤에 남겨 둔다 */}
        <div className="txt">
          <div className={told ? 'was' : undefined} aria-hidden={told ? true : undefined}>{ask}</div>
          <div role="status">{told && <>
            <p className="when">{right ? '맞았어요!' : '아쉬워요.'} {told.run > 1 ? `${told.run}일째 풀고 있어요` : '내일 새 문제가 나와요'}</p>
            <h2>{josa(told.ai, '이에요', '예요')}</h2>
            <p className="asked">대신 {josa(told.said.join(', '), '을', '를')} 말했어요</p>
          </>}</div>
        </div>
        <div className="then">
          {told ? <>
            <Link className="main" href={`/q/${d.slug}`}>이어서 풀기</Link>
            <button className="link" type="button" onClick={async () => setSent(await share(text, location.origin))}>{sent === 'copied' ? '복사했어요' : sent === 'paste' ? '복사하지 못했어요' : '친구에게 보내기'}</button>
          </> : <span role="status">{note || `${week(d.week)}의 AI 답변`}</span>}
          <a className="link" href={page(d.slug)}>출처: GenRank.com</a>
        </div>
      </div>
      <ul className="six6">
        {SIX.map((ai) => <li key={ai}>{told
          ? <div className={`who1 ${ai === told.ai ? 'odd' : 'said'}`}><Icon ai={ai} /><span className={ai === told.pick ? 'my' : undefined}>{ai}</span><span className="hid">{ai === told.ai ? ', 정답이에요' : `, ${name} 말했어요`}{ai === told.pick ? ', 내가 고른 답' : ''}</span></div>
          : <button className="who1" type="button" onClick={() => pick(ai)}><Icon ai={ai} />{ai}</button>}</li>)}
      </ul>
    </section>
  );
}

'use client';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { List, ListItem } from '@astryxdesign/core/List';
import { Pagination } from '@astryxdesign/core/Pagination';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import type { Card, Find, Today as Day } from '@/lib/play';
import { Foam } from '@/lib/foam';
import { read, week } from '@/lib/record';
import { GAME, GAME_TITLE } from '@/lib/report';
import { norm, page as source } from '@/lib/rules';
import { Today } from './today';

const NEW = 5, PER = 12, ALL = '전체';
const FAQ = [
  ['AI 여섯 개는 무엇인가요?', 'ChatGPT, Claude, Gemini, 네이버 AI 브리핑, 네이버 AI탭, 구글 AI 개요예요. 여섯 개 모두 똑같은 질문을 받았어요.'],
  ['AI에게 언제 물어본 답인가요?', '퀴즈 맨 아래에 날짜가 적혀 있어요. 답변은 GenRank.com이 매주 모은 거예요. 다 풀면 AI가 쓴 원문도 볼 수 있어요.'],
  ['줄여서 적어도 되나요?', '네. “해운대해수욕장”은 “해운대”라고만 적어도 맞은 걸로 쳐요.'],
  ['내가 적은 답은 어디에 쓰이나요?', '몇 명이 같은 답을 적었는지 보여 줄 때만 써요. 이름이나 연락처는 받지 않아요.'],
];

export function Home({ all, day, finds }: { all: Card[]; day: Day | null; finds: Find[] }) {
  const router = useRouter(), params = useSearchParams();
  const cat = params.get('c') ?? ALL, sort = params.get('s') === 'hot' ? 'hot' : 'new', find = params.get('q') ?? '';
  const wall = useRef<HTMLElement>(null), foam = useRef<Foam | null>(null);
  const [solved, setSolved] = useState<ReturnType<typeof read>['solved']>({});
  const set = (change: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) if (v) p.set(k, v); else p.delete(k);
    window.history.replaceState(null, '', p.size ? `/?${p}` : '/');
  };

  useEffect(() => setSolved(read().solved), []);
  useEffect(() => { const f = (foam.current = new Foam(wall.current!, true)); return () => f.stop(); }, []);
  useLayoutEffect(() => foam.current?.again(), [solved]);

  const key = norm(find), browsing = !key && cat === ALL && sort === 'new';
  let rows = all.filter((q) => (cat === ALL || q.cat === cat) && (!key || norm(q.title + q.cat).includes(key)));
  if (sort === 'hot') rows = [...rows].sort((a, b) => b.players - a.players);
  if (browsing) rows = rows.slice(NEW);
  const last = Math.max(1, Math.ceil(rows.length / PER)), page = Math.min(last, Math.max(1, Number(params.get('p')) || 1));
  const turn = (n: number) => {
    set({ p: n > 1 ? String(n) : '' });
    requestAnimationFrame(() => { const el = document.getElementById('list')!, y = el.getBoundingClientRect().top; if (y < 72) window.scrollTo(0, y + window.scrollY - 88); });
  };
  // 퀴즈가 늦게 열리면 기다리는 중이라고 알려 준다
  const [slow, setSlow] = useState(false), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const opening = (e: MouseEvent<HTMLElement>) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && (e.target as HTMLElement).closest('a[href^="/q/"]')) { clearTimeout(timer.current); timer.current = window.setTimeout(() => setSlow(true), 1200); } };
  const first = all.find((q) => !solved[q.slug]) ?? all[0];

  return (
    <main className="sheet home" onClickCapture={opening}>
      {slow && <p className="wait" role="status">퀴즈를 여는 중이에요</p>}
      <div className="hd">
        <img className="logo" src="/logo.png" width={866} height={240} alt="육감퀴즈" />
        <nav className="menu" aria-label="메뉴"><a href={day ? '#today' : '#new'}>{day ? '오늘의 한 문제' : '새 퀴즈'}</a><a href="#all">퀴즈 고르기</a><a href="#how">푸는 법</a><a href="#faq">자주 묻는 질문</a><Link href="/reports">보고서</Link></nav>
        {first && <Link className="go" href={`/q/${first.slug}`}>퀴즈 풀기</Link>}
      </div>
      <section className="hero" id="new">
        <div className="ask">
          <h1>AI <span className="six"><span className="edge" aria-hidden="true" data-t="여섯 개" /><span className="hue">여섯 개</span></span>는 뭐라고 했을까?</h1>
          <p className="sub">AI 여섯 개에게 똑같이 물어본 답을, 친구와 맞혀 보는 퀴즈예요</p>
        </div>
        {day && <Today key={day.day} d={day} />}
        {!all.length && <p className="none">퀴즈를 준비하고 있어요. 조금 뒤에 다시 들러 주세요</p>}
        <section className="field" ref={wall} aria-label="새 퀴즈">
          {all.slice(0, NEW).map((q, i) => {
            const s = solved[q.slug];
            return (
              <Link key={q.slug} className={`q${i ? '' : ' big'}${s ? ' did' : ''}`} data-k={q.slug} href={`/q/${q.slug}`}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); foam.current!.pick(q.slug, () => router.push(`/q/${q.slug}`)); }}>
                {!i && <span className="tag">방금 나온 퀴즈</span>}
                <span className="ttl">{q.title}</span>
                {s && <span className="pen score">{s.of}개 중 {s.got}개 맞힘</span>}
              </Link>
            );
          })}
        </section>
      </section>

      {finds.length > 0 && <section className="sec" id="finds" aria-label="이번 주에 찾은 사실">
        <div className="in">
          <div className="rise"><p className="eye">이번 주에 찾은 사실</p><h2>여섯 개의 답을 모아 보니 이랬어요</h2></div>
          <ul className="finds">
            {finds.map((f) => <li key={f.slug}><p className="fq">{f.question}</p><h3>{f.title}</h3><p className="why">{f.why}</p><div className="fa"><Link className="do" href={`/q/${f.slug}`}>{f.act}</Link><a className="link" href={source(f.slug)}>출처: GenRank.com</a></div></li>)}
          </ul>
          <Link className="rep" href={`/reports/${GAME}`}><span className="rk">보고서</span><b>{GAME_TITLE}</b><ChevronRight className="chev" size={20} strokeWidth={1.75} aria-hidden /></Link>
        </div>
      </section>}

      <section className="sec gray" id="all" aria-label="퀴즈 고르기">
        <div className="in">
          <div className="lead rise"><p className="eye">퀴즈 고르기</p><h2>궁금한 질문부터<br />하나씩 풀어 보세요</h2><p>여행지부터 웹툰까지, 매주 새 퀴즈가 올라와요</p></div>
          <nav className="cats" aria-label="주제 고르기">
            {[ALL, ...new Set(all.map((q) => q.cat))].map((c) => <button key={c} type="button" className={c === cat ? 'cat cur' : 'cat'} aria-pressed={c === cat} onClick={() => set({ c: c === ALL ? '' : c, p: '' })}>{c}</button>)}
          </nav>
          <div className="bar" id="list">
            <h3>{browsing ? '지난 퀴즈' : '퀴즈'} <span className="cnt">{rows.length}개</span></h3>
            <SegmentedControl className="sorts" label="정렬" value={sort} onChange={(v) => set({ s: v === 'hot' ? 'hot' : '', p: '' })}>
              <SegmentedControlItem value="new" label="최신순" /><SegmentedControlItem value="hot" label="인기순" />
            </SegmentedControl>
            <div className="seek"><TextInput type="search" label="퀴즈 찾기" isLabelHidden placeholder="퀴즈 찾기" value={find} onChange={(v) => set({ q: v, p: '' })} hasClear /></div>
          </div>
          {rows.length > 0 ? (
            <div className="panel">
              <List className="rows">
                {rows.slice((page - 1) * PER, page * PER).map((q) => {
                  const s = solved[q.slug];
                  return <ListItem key={q.slug} href={`/q/${q.slug}`} label={q.title}
                    description={`${q.cat} · 답 ${q.size}개${q.players >= 10 ? ` · ${q.players}명이 풀었어요` : ''}`}
                    endContent={s ? <Badge label={`${s.got}개 맞힘`} variant="blue" /> : <ChevronRight className="chev" size={18} strokeWidth={1.75} aria-hidden />} />;
                })}
              </List>
            </div>
          ) : <p className="none">찾으시는 퀴즈가 아직 없어요</p>}
          {last > 1 && <div className="pager"><Pagination label="목록 쪽 번호" page={page} totalPages={last} onChange={turn} /></div>}
        </div>
      </section>

      <section className="sec" id="how" aria-label="푸는 법">
        <div className="in">
          <div className="rise"><p className="eye">푸는 법</p><h2>세 번 빗나갈 때까지<br />마음껏 적어 보세요</h2></div>
          <ol className="steps">
            <li><b>01</b><h3>떠오르는 답을 적어요</h3><p>거품에 든 답을 맞히면 거품이 터져요. 많은 AI가 말한 답일수록 거품이 커요.</p></li>
            <li><b>02</b><h3>빗나가면 초성이 보여요</h3><p>기회가 하나 줄어드는 대신, 거품 하나의 초성을 보여 드려요.</p></li>
            <li><b>03</b><h3>친구에게 보내요</h3><p>답은 가리고 몇 개 맞혔는지만 보내요.</p></li>
          </ol>
        </div>
      </section>

      <section className="sec gray" id="faq" aria-label="자주 묻는 질문">
        <div className="in">
          <div className="rise"><p className="eye">자주 묻는 질문</p><h2>이런 게 궁금하셨나요?</h2></div>
          <div className="faq">{FAQ.map(([q, a]) => <Collapsible key={q} trigger={q} defaultIsOpen={false}><p>{a}</p></Collapsible>)}</div>
        </div>
      </section>
      <footer className="foot"><div className="in">
        <span className="who"><img src="/mark.png" width={212} height={256} alt="" />육감퀴즈</span>
        {all[0] && <p>{week(all.map((q) => q.week).sort().at(-1)!)}의 AI 답변, <a href="https://www.genrank.com/ko-kr">출처: GenRank.com</a></p>}
        <p><Link href="/reports">보고서 모두 보기</Link></p>
      </div></footer>
    </main>
  );
}

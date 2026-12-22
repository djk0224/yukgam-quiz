'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { Ask, Quiz, View } from '@/lib/play';
import { Foam } from '@/lib/foam';
import { read, week, write } from '@/lib/record';
import { goals } from '@/lib/goal';
import { GAME } from '@/lib/report';
import { page } from '@/lib/rules';
import { send, share } from '@/lib/send';

const ask = (body: Ask) => send<View>('/api/play', body);
const START = '세 번 빗나가면 끝나요';

export function Play({ quiz: q, order }: { quiz: Quiz; order: { slug: string; title: string }[] }) {
  const [v, setV] = useState<View | null>(null), [text, setText] = useState(''), [message, setMessage] = useState(START);
  const [ready, setReady] = useState(false), [solved, setSolved] = useState<Record<string, unknown>>({});
  const [sent, setSent] = useState<'' | 'copied' | 'paste'>('');
  const wall = useRef<HTMLElement>(null), foam = useRef<Foam | null>(null), wait = useRef(false);
  const done = !!v?.done, tries = v?.tries ?? [], got = v?.found.length ?? 0, size = q.bubbles.length, miss = v?.miss ?? 0;

  // 풀던 문제면 이어서, 다 푼 문제면 결과부터 보여 준다
  useEffect(() => {
    const r = read(); setSolved(r.solved);
    const id = r.plays[q.slug];
    if (!id) { setReady(true); return; }
    ask({ do: 'resume', play: id, edition: q.edition }).then((x) => { setV(x); }, () => write((r) => { delete r.plays[q.slug]; })).finally(() => setReady(true));
  }, [q.slug, q.edition]);
  useEffect(() => { if (!ready) return; const f = (foam.current = new Foam(wall.current!, false)); return () => f.stop(); }, [ready]);
  useLayoutEffect(() => { if (foam.current) { foam.current.people = !!v?.people; foam.current.sync(text, tries.length); } });

  const take = useCallback((x: View) => {
    setV(x); setMessage(x.message || START);
    write((r) => { r.plays[q.slug] = x.play; if (x.done && !r.solved[q.slug]) r.solved[q.slug] = { got: x.found.length, of: size }; });
    if (x.done) setSolved(read().solved);
  }, [q.slug, size]);
  const pen = useRef<HTMLInputElement>(null), typing = useRef(false);
  const go = async (body: Pick<Ask, 'do' | 'text'>) => {
    if (wait.current || !ready) return;
    wait.current = true;
    const slow = setTimeout(() => setMessage('확인하는 중이에요'), 800);
    // 응답을 기다리는 동안 다음 답을 적어도 지워지지 않게, 적은 칸은 보내자마자 비운다
    if (body.text) setText('');
    try { take(await ask({ ...body, play: v?.play, edition: q.edition, again: !!read().solved[q.slug] })); }
    catch (e) { if (body.text) setText((t) => t || body.text!); setMessage((e as Error).message); }
    finally { clearTimeout(slow); wait.current = false; }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const now = () => { const t = pen.current?.value ?? ''; if (t.trim()) go({ do: 'guess', text: t }); };
    // 한글은 마지막 글자가 다 만들어진 뒤에 보낸다
    if (typing.current) setTimeout(now, 30); else now();
  };
  const again = () => { write((r) => { delete r.plays[q.slug]; }); setV(null); setText(''); setMessage(START); setSent(''); };

  const verdict = got === size ? `${got}개를 모두 맞혔어요` : got ? `${size}개 중 ${got}개를 맞혔어요` : '하나도 못 맞혔어요';
  const shareText = done ? `육감퀴즈\n${q.question}\nAI 여섯 개는 뭐라고 했을까?\n${q.bubbles.map((_, i) => (v.found.includes(i) ? '🔵' : '🫧')).join('')}\n${verdict}` : '';
  const url = typeof location === 'undefined' ? '' : `${location.origin}/q/${q.slug}`;
  const at = order.findIndex((o) => o.slug === q.slug), after = [...order.slice(at + 1), ...order.slice(0, at)];
  const next = after.find((o) => !solved[o.slug]) ?? after[0];
  const source = page(q.slug), P = v?.people;
  // 다 푼 뒤에는 답을 모아 알게 된 사실과, 그 답을 바로 열어 볼 곳을 보여 준다
  const names = q.bubbles.map((_, i) => (v?.shown[i] ?? []).join(' ').replace(/\u00a0/g, ' ')), six = names.filter((_, i) => q.bubbles[i].n === 6);
  const fact = !six.length ? 'AI 여섯 개가 모두 말한 답은 하나도 없었어요' : six.length === 1 ? `AI 여섯 개가 모두 말한 답은 ${six[0]} 하나뿐이에요` : `AI 여섯 개가 모두 말한 답은 ${six.length}개예요. ${six.join(', ')}`;
  const to = done ? goals(q.cat, q.question, names) : null;

  return (
    <main className="sheet">
      <div className="hd">
        <Link className="gohome" href="/" aria-label="육감퀴즈, 퀴즈 목록으로"><img className="logo" src="/logo.png" width={866} height={240} alt="" /></Link>
        <Link className="back go" href="/">퀴즈 목록</Link>
      </div>
      <header className="head"><div className="ask">
        <h1>{q.question}</h1>
        <p className="sub">{done ? fact : 'AI 여섯 개는 뭐라고 했을까요? 많이 말한 답일수록 거품이 커요'}</p>
      </div></header>

      <section className="wall" ref={wall} role="list" aria-label="AI가 말한 답">
        {q.bubbles.map((b, i) => {
          const say = v?.shown[i], hit = v?.found.includes(i), cls = hit ? ' hit' : done ? ' on' : say ? ' tip' : '', people = P?.by[i];
          return (
            <span key={i} className={`a r${i % 5}`} role="listitem" data-n={b.n} aria-label={hit || done ? `${say!.join(' ')}, AI ${b.n}개` : say ? `초성 ${say.join(' ')}` : `AI ${b.n}개가 말한 답, 아직 가려져 있어요`}>
              {b.w.map((w, k) => <span key={k} aria-hidden="true" className={`w${cls}`} style={hit || done ? undefined : { width: `${w}em` }}>{say?.[k] ?? '\u00a0'}{' '}</span>)}
              {done && <span className="n" aria-hidden="true">AI {b.n}개{people ? ` · ${people}명` : ''}</span>}
            </span>
          );
        })}
      </section>

      <div className="dock">
        {!done && <>
          <form className="pill" onSubmit={submit}>
            <input ref={pen} onCompositionStart={() => { typing.current = true; }} onCompositionEnd={() => { typing.current = false; }} className="pen" aria-label="AI가 말했을 답" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" maxLength={30} placeholder="떠오르는 답 적기" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="main" type="submit" onMouseDown={(e) => e.preventDefault()}>적기</button>
          </form>
          <div className="row">
            <div className="sayside"><span className="say" role="status">{message}</span></div>
            <ul className="pen tries" aria-label="적은 답">{tries.map((t, i) => <li key={i}><span className={t.n ? '' : 'miss'}>{t.t}</span>{t.n > 0 && <small> {t.n}개</small>}</li>)}</ul>
            <div className="left">
              <span className="lives" role="img" aria-label={`남은 기회 ${3 - miss}번`}>기회{[0, 1, 2].map((k) => <span key={k} className={k < 3 - miss ? 'chance' : 'chance used'} />)}</span>
              <button className="quit" type="button" onClick={() => go({ do: 'reveal' })}>답 보기</button>
            </div>
          </div>
        </>}
        {done && (
          <section className="result" aria-label="결과">
            <div className="rtop"><h2 className="verdict">{verdict}</h2><div className="links"><button className="link" type="button" onClick={again}>다시 풀기</button><a className="link" href={source}>AI 답변 원문 보기</a></div></div>
            {tries.length > 0 && <div className="mine"><span className="cap">내가 적은 답</span><ul className="pen">{tries.map((t, i) => <li key={i}><span className={t.n ? '' : 'miss'}>{t.t}</span></li>)}</ul></div>}
            {P && <div className="mine crowd"><span className="cap">{P.total}명이 풀었어요{P.also.length ? '. 거품에는 없지만 많이 적은 답' : ''}</span>{P.also.length > 0 && <ul className="pen">{P.also.map((t) => <li key={t.t}>{t.t} <small>{t.n}명</small></li>)}</ul>}</div>}
            {to && <div className="goal"><span className="cap">{to.label}</span><ul>{to.links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener">{l.name}</a></li>)}</ul></div>}
            {q.slug === GAME && <div className="mine rline"><span className="cap">AI는 왜 이 게임들을 말했을까요?</span><Link className="link" href={`/reports/${GAME}`}>보고서 읽기</Link></div>}
            <div className="acts">
              {next && <Link className="main nextq" href={`/q/${next.slug}`}><span className="nx">다음 퀴즈</span><span className="nq">{next.title}</span></Link>}
              <button className="quiet" type="button" onClick={async () => setSent(await share(shareText, url))}>{sent === 'copied' ? '복사했어요' : '친구에게 보내기'}</button>
            </div>
            {sent === 'paste' && <p className="paste">{shareText}{'\n'}{url}</p>}
          </section>
        )}
      </div>
      <footer className="src">{week(q.week)}의 AI 답변, <a href={source}>출처: GenRank.com</a></footer>
    </main>
  );
}

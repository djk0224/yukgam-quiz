'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { Ask, Quiz, View } from '@/lib/play';
import { Foam } from '@/lib/foam';
import { read, week, write } from '@/lib/record';

const ask = async (body: Ask): Promise<View> => {
  const r = await fetch('/api/play', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok || !v.play) throw new Error(v.error ?? '답을 못 보냈어요. 다시 적어 주세요');
  return v;
};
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
    setV(x); if (x.message) setMessage(x.message);
    write((r) => { r.plays[q.slug] = x.play; if (x.done && !r.solved[q.slug]) r.solved[q.slug] = { got: x.found.length, of: size }; });
    if (x.done) setSolved(read().solved);
  }, [q.slug, size]);
  const pen = useRef<HTMLInputElement>(null), typing = useRef(false);
  const send = async (body: Pick<Ask, 'do' | 'text'>) => {
    if (wait.current || !ready) return;
    wait.current = true;
    // 응답을 기다리는 동안 다음 답을 적어도 지워지지 않게, 적은 칸은 보내자마자 비운다
    if (body.text) setText('');
    try { take(await ask({ ...body, play: v?.play, edition: q.edition, again: !!read().solved[q.slug] })); }
    catch (e) { if (body.text) setText((t) => t || body.text!); setMessage(e instanceof TypeError ? '인터넷 연결을 확인해 주세요' : (e as Error).message); }
    finally { wait.current = false; }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const go = () => { const t = pen.current?.value ?? ''; if (t.trim()) send({ do: 'guess', text: t }); };
    // 한글은 마지막 글자가 다 만들어진 뒤에 보낸다
    if (typing.current) setTimeout(go, 30); else go();
  };
  const again = () => { write((r) => { delete r.plays[q.slug]; }); setV(null); setText(''); setMessage(START); setSent(''); };

  const verdict = got === size ? `${got}개를 모두 맞혔어요` : got ? `${size}개 중 ${got}개를 맞혔어요` : '하나도 못 맞혔어요';
  const shareText = done ? `육감퀴즈\n${q.question}\nAI 여섯 개는 뭐라고 했을까?\n${q.bubbles.map((_, i) => (v.found.includes(i) ? '🔵' : '🫧')).join('')}\n${verdict}` : '';
  const url = typeof location === 'undefined' ? '' : `${location.origin}/q/${q.slug}`;
  const share = async () => {
    // 휴대폰에서는 카카오톡 같은 앱을 바로 고르고, PC에서는 복사한다
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ text: shareText, url }); } catch { /* 고르지 않고 닫음 */ } return; }
    try { await navigator.clipboard.writeText(`${shareText}\n${url}`); setSent('copied'); } catch { setSent('paste'); }
  };
  const at = order.findIndex((o) => o.slug === q.slug), after = [...order.slice(at + 1), ...order.slice(0, at)];
  const next = after.find((o) => !solved[o.slug]) ?? after[0];
  const source = `https://www.genrank.com/ko-kr/q/${q.slug}`, P = v?.people;

  return (
    <main className="sheet">
      <div className="hd">
        <Link className="gohome" href="/" aria-label="육감퀴즈, 퀴즈 목록으로"><img className="logo" src="/logo.png" width={866} height={240} alt="" /></Link>
        <Link className="back go" href="/">퀴즈 목록</Link>
      </div>
      <header className="head"><div className="ask">
        <h1>{q.question}</h1>
        <p className="sub">{done ? `글자가 클수록 많은 AI가 말한 답이에요${got ? '. 파란 글자는 내가 맞힌 답이에요' : ''}` : 'AI 여섯 개는 뭐라고 했을까요? 많이 말한 답일수록 거품이 커요'}</p>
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
              <button className="quit" type="button" onClick={() => send({ do: 'reveal' })}>답 보기</button>
            </div>
          </div>
        </>}
        {done && (
          <section className="result" aria-label="결과">
            <div className="rtop"><h2 className="verdict">{verdict}</h2><div className="links"><button className="link" type="button" onClick={again}>다시 풀기</button><a className="link" href={source}>AI 답변 원문 보기</a></div></div>
            {tries.length > 0 && <div className="mine"><span className="cap">내가 적은 답</span><ul className="pen">{tries.map((t, i) => <li key={i}><span className={t.n ? '' : 'miss'}>{t.t}</span></li>)}</ul></div>}
            {P && <div className="mine crowd"><span className="cap">{P.total}명이 풀었어요{P.also.length ? '. 거품에는 없지만 많이 적은 답' : ''}</span>{P.also.length > 0 && <ul className="pen">{P.also.map((t) => <li key={t.t}>{t.t} <small>{t.n}명</small></li>)}</ul>}</div>}
            <div className="acts">
              {next && <Link className="main nextq" href={`/q/${next.slug}`}><span className="nx">다음 퀴즈</span><span className="nq">{next.title}</span></Link>}
              <button className="quiet" type="button" onClick={share}>{sent === 'copied' ? '복사했어요' : '친구에게 보내기'}</button>
            </div>
            {sent === 'paste' && <p className="paste">{shareText}{'\n'}{url}</p>}
          </section>
        )}
      </div>
      <footer className="src">{week(q.week)}의 AI 답변, 출처 <a href={source}>GenRank.com</a></footer>
    </main>
  );
}

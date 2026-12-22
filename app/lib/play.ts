import 'server-only';
import { all, one, run } from './db';
import { hint, match, norm, VAGUE, width, words, type Answer } from './rules';

export type Card = { slug: string; title: string; cat: string; size: number; players: number; week: string };
/** 문제 화면에 보내는 것. 답은 없고 거품 크기를 정할 수만 있다 */
export type Quiz = Card & { question: string; edition: number; bubbles: { n: number; w: number[] }[] };
export type People = { total: number; by: number[]; also: { t: string; n: number }[] } | null;
export type View = {
  play: string;
  miss: number;
  done: boolean;
  message: string;
  tries: { t: string; n: number }[];
  found: number[];
  /** 거품 번호 → 보여 줄 낱말. 맞힌 답과 초성, 끝난 뒤에는 모든 답 */
  shown: Record<number, string[]>;
  people: People;
};

type QuizRow = { slug: string; question: string; title: string; cat: string; week: string; edition: number; players: number; answers: string };
type PlayRow = { id: string; slug: string; edition: number; found: string; tips: string; tries: string; miss: number; over: number; counted: number };

const JOIN = "from quiz q join edition e on e.id=q.edition where q.state='live'";
const card = (r: QuizRow): Card => ({ slug: r.slug, title: r.title, cat: r.cat, size: JSON.parse(r.answers).length, players: Number(r.players), week: r.week });

export const cards = async () => (await all<QuizRow>(`select q.*, e.answers ${JOIN} order by q.pos desc`)).map(card);

export async function quiz(slug: string): Promise<Quiz | null> {
  const r = await one<QuizRow>(`select q.*, e.answers ${JOIN} and q.slug=?`, [slug]);
  if (!r) return null;
  const list: Answer[] = JSON.parse(r.answers);
  return { ...card(r), question: r.question, edition: Number(r.edition), bubbles: list.map(([name, n]) => ({ n, w: words(name).map(width) })) };
}

// 사람들의 답은 열 명이 넘게 풀었을 때부터, 정답이 아닌 답은 세 명 이상 적었을 때만 보여 준다
const MANY = 10, SAME = 3;
const RUDE = /씨발|시발|ㅅㅂ|병신|ㅂㅅ|지랄|좆|존나|새끼|개년|보지|자지|섹스|창녀|느금|니애미|니엄마|한남충|김치녀|홍어|틀딱|자살|https?|www|\d{6,}/;

async function people(slug: string, list: Answer[]): Promise<People> {
  const total = Number((await one<{ players: number }>('select players from quiz where slug=?', [slug]))?.players ?? 0);
  if (total < MANY) return null;
  const rows = await all<{ key: string; name: string; n: number }>('select key,name,n from tally where slug=? order by n desc limit 200', [slug]);
  const by = new Map(rows.map((r) => [r.key, Number(r.n)])), keys = list.map((a) => norm(a[0]));
  return {
    total,
    by: keys.map((k) => by.get(k) ?? 0),
    also: rows.filter((r) => !keys.includes(r.key) && Number(r.n) >= SAME && !RUDE.test(r.name)).slice(0, 3).map((r) => ({ t: r.name, n: Number(r.n) })),
  };
}

async function view(p: PlayRow, list: Answer[], message = ''): Promise<View> {
  const found: number[] = JSON.parse(p.found), tips: number[] = JSON.parse(p.tips), done = !!Number(p.over), shown: View['shown'] = {};
  list.forEach(([name], i) => {
    if (done || found.includes(i)) shown[i] = words(name);
    else if (tips.includes(i)) shown[i] = words(name).map(hint);
  });
  return { play: p.id, miss: Number(p.miss), done, message, tries: JSON.parse(p.tries).map((t: { t: string; n: number }) => ({ t: t.t, n: t.n })), found, shown, people: done ? await people(p.slug, list) : null };
}

const lists = async (edition: number) => {
  const e = await one<{ slug: string; question: string; answers: string; extras: string }>('select e.*, q.question from edition e join quiz q on q.slug=e.slug where e.id=?', [edition]);
  return e && { slug: e.slug, question: e.question, answers: JSON.parse(e.answers) as Answer[], extras: JSON.parse(e.extras) as Answer[] };
};

export type Ask = { do: 'guess' | 'reveal' | 'resume'; play?: string; edition?: number; text?: string; again?: boolean };

export async function act(ask: Ask): Promise<View | null> {
  let p = ask.play ? await one<PlayRow>('select * from play where id=?', [ask.play]) : undefined;
  if (ask.do === 'resume' && !p) return null;
  const e = await lists(Number(p?.edition ?? ask.edition));
  if (!e) return null;
  // 답이 새로 바뀐 퀴즈는 예전 자리에 맞춰 보여 줄 수 없으니 처음부터 푼다
  if (p && ask.edition !== undefined && Number(p.edition) !== ask.edition) {
    if (JSON.stringify((await lists(ask.edition))?.answers) !== JSON.stringify(e.answers)) return ask.do === 'resume' ? null : act({ ...ask, play: undefined });
  }
  p ??= { id: crypto.randomUUID(), slug: e.slug, edition: Number(ask.edition), found: '[]', tips: '[]', tries: '[]', miss: 0, over: 0, counted: ask.again ? 0 : 1 };
  if (ask.do === 'resume' || Number(p.over)) return view(p, e.answers);

  let message = '';
  const found: number[] = JSON.parse(p.found), tips: number[] = JSON.parse(p.tips), tries: { key: string; t: string; n: number }[] = JSON.parse(p.tries);
  if (ask.do === 'reveal') p.over = 1;
  else {
    const raw = (ask.text ?? '').trim().slice(0, 30), all2 = [...e.answers, ...e.extras], hit = match(all2, raw, e.answers.length, e.question);
    const key = hit < 0 ? norm(raw) : norm(all2[hit][0]);
    if (!key) return view(p, e.answers, '답을 적어 주세요');
    if (hit === VAGUE) return view(p, e.answers, '조금 더 자세히 적어 주세요');
    if (tries.some((t) => t.key === key)) return view(p, e.answers, '이미 적은 답이에요');
    const n = hit < 0 ? 0 : all2[hit][1], name = hit < 0 ? raw : all2[hit][0];
    if (n) message = `AI ${n}개가 말했어요`;
    else {
      p.miss = Number(p.miss) + 1;
      const next = e.answers.findIndex((_, i) => !found.includes(i) && !tips.includes(i));
      if (next >= 0) tips.push(next);
      message = p.miss >= 3 ? '세 번 빗나갔어요' : next >= 0 ? '빗나갔어요. 초성 공개' : '빗나갔어요';
    }
    if (hit >= 0 && hit < e.answers.length) found.push(hit);
    if (Number(p.counted)) {
      if (!tries.length) await run('update quiz set players=players+1 where slug=?', [p.slug]);
      await run('insert into tally values(?,?,?,?,1) on conflict(slug,key) do update set n=n+1', [p.slug, key, name, n]);
    }
    tries.push({ key, t: name, n });
    if (Number(p.miss) >= 3 || found.length === e.answers.length || tries.length >= 60) p.over = 1;
  }
  p = { ...p, found: JSON.stringify(found), tips: JSON.stringify(tips), tries: JSON.stringify(tries) };
  await run('insert or replace into play(id,slug,edition,found,tips,tries,miss,over,counted,at) values(?,?,?,?,?,?,?,?,?,?)', [p.id, p.slug, p.edition, p.found, p.tips, p.tries, p.miss, p.over, p.counted, new Date().toISOString()]);
  return view(p, e.answers, message);
}

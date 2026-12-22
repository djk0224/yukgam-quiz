import 'server-only';
import { all, one, run } from './db.ts';
import { kst, pickDay, type Day } from './day.ts';
import { hint, josa, match, norm, VAGUE, width, words, type Answer } from './rules';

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

/** 오늘의 한 문제. 정답은 고른 뒤에만 보낸다 */
export type Today = { day: string; slug: string; name: string; question: string; week: string };
export type Told = { day: string; pick: string; ai: string; said: string[] };
export async function today(): Promise<Today | null> {
  const d = await pickDay(kst());
  if (!d) return null;
  const q = await one<{ question: string }>('select question from quiz where slug=?', [d.slug]);
  return { day: d.day, slug: d.slug, name: d.name, question: q!.question, week: d.week };
}
export async function tell(day: string, pick: string): Promise<Told | null> {
  const d = await one<Day>('select * from day where day=?', [day]);
  if (!d) return null;
  // 한 줄에 들어갈 만큼만 보여 준다
  const said: string[] = JSON.parse(d.said);
  while (said.length > 1 && said.join(', ').length > 20) said.pop();
  return { day, pick, ai: d.ai, said };
}

/** 이번 주에 찾은 사실. 답은 알려 주지 않는다 */
export type Find = { slug: string; question: string; title: string; why: string; act: string };
const KINDS = ['게임', '도시', '품종', '영화', '웹툰', '나라', '앱', '그룹', '밴드', '구단', '시장', '브랜드', '축제', '언어', '크리에이터', '페스티벌', '해수욕장', '단편소설', '미드', '프로그램', '사이트', '애니메이션', '테마파크', '시상식', '섬'];
export async function finds(): Promise<Find[]> {
  const rows = (await all<QuizRow & { extras: string }>(`select q.*, e.answers, e.extras ${JOIN} order by q.pos desc`)).map((r) => {
    const a: Answer[] = JSON.parse(r.answers), kind = KINDS.map((k) => [r.question.lastIndexOf(k), k] as const).sort((x, y) => y[0] - x[0])[0];
    return { slug: r.slug, question: r.question, kind: kind[0] < 0 ? '답' : kind[1], six: a.filter((x) => x[1] === 6).length, most: a[0][1], every: a.length + JSON.parse(r.extras).length };
  });
  type Row = (typeof rows)[number];
  const top = Math.max(0, ...rows.map((r) => r.six)), used = new Set<string>(), out: Find[] = [];
  // 새 퀴즈부터 찾아서, 새 퀴즈가 올라오는 주마다 사실도 바뀐다
  const add = (ok: (r: Row) => boolean, say: (r: Row) => Omit<Find, 'slug' | 'question'>) => { const r = rows.find((r) => !used.has(r.slug) && ok(r)); if (r) { used.add(r.slug); out.push({ slug: r.slug, question: r.question, ...say(r) }); } };
  add((r) => r.six === 1 && r.every >= 25, (r) => ({ title: `여섯 개가 모두 말한 ${josa(r.kind, '은', '는')} 딱 하나였어요`, why: `나온 ${josa(r.kind, '은', '는')} 모두 ${r.every}개인데, 의견이 다 모인 건 그 하나뿐이에요.`, act: `그 ${r.kind} 맞혀 보기` }));
  add((r) => !r.six && r.every >= 25, (r) => ({ title: `여섯 개가 모두 고른 ${josa(r.kind, '은', '는')} 하나도 없었어요`, why: `모두 ${r.every}개가 나왔는데, 가장 많이 겹친 것도 AI ${r.most}개까지예요.`, act: `그 ${r.kind} 맞혀 보기` }));
  add((r) => top > 1 && r.six === top, (r) => ({ title: `여섯 개가 입을 모은 ${josa(r.kind, '이', '가')} ${r.six}개나 있었어요`, why: '여섯 개의 답이 가장 많이 겹친 질문 가운데 하나예요.', act: `그 ${r.kind} 맞혀 보기` }));
  return out;
}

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

/** 보고서에 쓰는, 사람들이 적은 답 전체. 욕설과 연락처는 뺀다 */
export async function tallies(slug: string) {
  const total = Number((await one<{ players: number }>('select players from quiz where slug=?', [slug]))?.players ?? 0);
  const rows = await all<{ name: string; hit: number; n: number }>('select name,hit,n from tally where slug=? order by n desc, key limit 500', [slug]);
  return { total, rows: rows.filter((r) => !RUDE.test(r.name)).map((r) => ({ name: r.name, hit: Number(r.hit), n: Number(r.n) })) };
}
export const answersOf = async (slug: string): Promise<Answer[]> => JSON.parse((await one<QuizRow>(`select q.*, e.answers ${JOIN} and q.slug=?`, [slug]))?.answers ?? '[]');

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

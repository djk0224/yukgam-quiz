// 퀴즈 엔진. 쓰는 법:
//   node engine/run.ts weekly [--budget 90] [--new 5]  새 주의 답을 받아 퀴즈를 갱신하고 새 퀴즈를 올린다
//   node engine/run.ts refresh                         공개 중인 퀴즈의 답을 모두 다시 받는다
//   node engine/run.ts review                          확인이 필요해 보류한 퀴즈 보기
//   node engine/run.ts approve <slug>                  보류한 퀴즈 올리기
//   node engine/run.ts off <slug>                      퀴즈 내리기
//   node engine/run.ts today [<slug> <답>]            오늘의 한 문제 보기, 직접 정하기
//   node engine/run.ts rebuild                         받아 둔 답으로 다시 만들기(이름 사전을 고친 뒤)
//   node engine/run.ts import <answers.jsonl> [--count 40]  저장해 둔 답변으로 처음 채우기
import { readFileSync } from 'node:fs';
import { all, one, run } from '../lib/db.ts';
import { kst, pickDay } from '../lib/day.ts';
import { ai, brief, norm } from '../lib/rules.ts';
import { build, type Built } from './build.ts';
import * as api from './genrank.ts';

const QUEUE: [string, string][] = JSON.parse(readFileSync(new URL('./queue.json', import.meta.url), 'utf8'));
const [cmd, ...rest] = process.argv.slice(2);
const opt = (name: string, d: number) => { const i = rest.indexOf('--' + name); return i < 0 ? d : Number(rest[i + 1]); };

type Quiz = { slug: string; question: string; cat: string; state: string; pos: number; week: string; edition: number; issues: string };

// 답변 글은 저장하지 않고, 받은 그 자리에서 확인할 때만 쓴다
const texts = new Map<string, string>();
async function save(raws: api.Raw[]) {
  for (const r of raws) if (r.text) texts.set(r.slug + r.week + r.model, r.text);
  for (const r of raws)
    if (ai(r.model)) await run('insert or replace into raw values(?,?,?,?,?)', [r.slug, r.week, r.model, r.question, JSON.stringify(r.names)]);
}
async function load(slug: string): Promise<api.Raw[]> {
  const rows = await all<any>('select * from raw where slug=? and week=(select max(week) from raw where slug=?)', [slug, slug]);
  return rows.map((r) => ({ ...r, names: JSON.parse(r.names), text: texts.get(r.slug + r.week + r.model) }));
}
/** 영어로만 적힌 거품 이름의 한글 표기를 GenRank에 물어보고 저장해 둔다 */
async function known(raws: api.Raw[], cat: string, ask: boolean) {
  const ids = [...new Set(raws.flatMap((r) => r.names.map((e) => e.id)))], got = new Map<string, string[]>();
  for (const r of await all<{ entity: string; names: string }>(`select * from alias where entity in (${ids.map(() => '?').join()})`, ids)) got.set(r.entity, JSON.parse(r.names));
  if (!ask) return got;
  for (const name of build(raws, cat, got).latin) {
    const e = raws.flatMap((r) => r.names).find((e) => norm(e.name).startsWith(norm(name)));
    if (!e || got.has(e.id) || api.left < 5) continue;
    let names: string[];
    // 이름 하나를 못 찾아도 나머지 퀴즈는 계속 만든다
    try { names = await api.aliases(e.id); } catch (x) { if (x instanceof api.Quota) throw x; console.error(`이름을 찾지 못했어요: ${name}`, (x as Error).message); continue; }
    got.set(e.id, names);
    await run('insert or replace into alias values(?,?)', [e.id, JSON.stringify(names)]);
  }
  return got;
}
const line = (b: Built) => b.answers.map((a) => `${a[0]} ${a[1]}`).join(', ');

/** 받아 둔 답으로 퀴즈를 만들어 올린다. 이상한 점이 있으면 새 퀴즈는 보류하고, 있던 퀴즈는 지난주 답을 그대로 둔다 */
async function make(slug: string, cat: string, { pos = 0, ask = false, force = false } = {}) {
  const raws = await load(slug);
  if (!raws.length) return 'none';
  const b = build(raws, cat, await known(raws, cat, ask)), { question, week } = raws[0];
  const old = await one<Quiz>('select * from quiz where slug=?', [slug]), ok = force ? b.answers.length > 2 : !b.issues.length;
  if (!ok) {
    if (old) await run('update quiz set issues=? where slug=?', [b.issues.join('\n'), slug]);
    else await run('insert into quiz(slug,question,title,cat,state,pos,week,issues) values(?,?,?,?,?,?,?,?)', [slug, question, brief(question), cat, 'held', 0, week, b.issues.join('\n')]);
    console.log(`보류  ${question}\n      ${b.issues.join('\n      ')}`);
    return 'held';
  }
  const last = old?.edition ? await one<{ answers: string; extras: string; week: string }>('select * from edition where id=?', [old.edition]) : undefined;
  const A = JSON.stringify(b.answers), X = JSON.stringify(b.extras);
  let edition = old?.edition;
  if (!last || last.answers !== A || last.extras !== X || last.week !== week)
    edition = Number((await run('insert into edition(slug,week,answers,extras,made) values(?,?,?,?,?)', [slug, week, A, X, new Date().toISOString()])).lastInsertRowid);
  if (old) await run('update quiz set question=?,title=?,cat=?,state=?,pos=?,edition=?,week=?,issues=null where slug=?', [question, brief(question), cat, old.state === 'off' ? 'off' : 'live', old.pos || pos, edition!, week, slug]);
  else await run('insert into quiz(slug,question,title,cat,state,pos,edition,week) values(?,?,?,?,?,?,?,?)', [slug, question, brief(question), cat, 'live', pos, edition!, week]);
  // 글을 함께 받았으면 새로 찾고, 이름만 다시 정리하는 중이면 아직 맞는 것만 남긴다
  const five = b.answers.filter((a) => a[1] === 5).map((a) => a[0]), read = raws.every((r) => r.text);
  for (const o of await all<{ name: string }>('select name from odd where slug=?', [slug])) if (read || !five.includes(o.name)) await run('delete from odd where slug=? and name=?', [slug, o.name]);
  if (read) for (const o of b.odd) await run('insert or replace into odd values(?,?,?,?,?)', [slug, o.name, o.ai, JSON.stringify(o.said), week]);
  console.log(`${old?.state === 'live' ? '갱신' : '새로'}  ${question}  ${line(b)}`);
  return 'live';
}
const top = async () => Number((await one<{ p: number }>('select max(pos) p from quiz'))?.p ?? 0) + 1;

// 대기열이 바닥나면 GenRank의 질문 목록에서 가볍게 풀 만한 것을 찾는다
const FIELDS: [string, string][] = [['places', '여행'], ['content', '볼거리'], ['activities', '취미'], ['animals', '반려동물'], ['events', '상식'], ['people', '상식']];
const DULL = /내 집|살기 좋은|골프|농부|가축|보험|대출|투자|주식|코인|암호화폐|부동산|아파트 (분양|시세)|병원|의원|약국|영양제|치료|수술|증상|법률|변호사|세무|회계|기업용|B2B|SaaS|소프트웨어|개발자|강사|학원|웨딩|업체|종교|정치|대통령|의대|대학|[A-Za-z]{4,}/;
async function discover(want: number): Promise<[string, string][]> {
  const out: [string, string][] = [], have = new Set((await all<{ slug: string }>('select slug from quiz')).map((r) => r.slug));
  const lists: [string, string][][] = [];
  for (const [field, cat] of FIELDS) {
    const body = await api.get(`/categories/${field}/questions`, { language: 'ko', limit: '200' });
    lists.push((body.questions ?? []).filter((q: any) => q.status !== 'archived' && !q.slug.includes('--') && !have.has(q.slug) && !DULL.test(q.text)).map((q: any) => [q.slug, cat]));
  }
  for (let i = 0; out.length < want && lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i] && out.length < want) out.push(l[i]);
  return out;
}

/** AI 여섯 개의 이번 주 답이 다 모였는지 */
const full = async (slug: string, week: string) => { const raws = await load(slug); return raws[0]?.week === week && new Set(raws.map((r) => ai(r.model))).size === 6; };
const LATE = '이번 주 답이 아직 다 모이지 않았어요. 다음에 이어서 해요';

async function weekly() {
  let budget = opt('budget', 90);
  const fresh = opt('new', 5), week = await api.latestWeek();
  budget--;
  console.log(`가장 최근에 측정이 끝난 주: ${week}`);
  const fetchAll = async (slugs: string[]) => {
    for (let i = 0; i < slugs.length; i += 25) { const part = slugs.slice(i, i + 25); await save(await api.results(part)); budget -= part.length; }
  };
  // 새 주가 나왔고 이번 주에 새 퀴즈를 아직 안 올렸을 때만 새 퀴즈를 더한다
  const mark = await one<{ names: string }>("select names from alias where entity='week'"), had = mark ? JSON.parse(mark.names) : { week: '', n: 0 };
  let need = had.week === week ? fresh - had.n : fresh;
  const note = () => run("insert or replace into alias values('week',?)", [JSON.stringify({ week, n: fresh - Math.max(0, need) })]);
  const seen = new Set((await all<{ slug: string }>('select slug from quiz')).map((r) => r.slug));
  let wait = QUEUE.filter(([s]) => !seen.has(s));
  const reserve = need > 0 ? Math.min(budget, need * 2 + 4) : 0;
  // 오래된 것부터 한도 안에서 갱신한다. 남은 것은 다음 날 이어서 한다
  const stale = await all<Quiz>("select * from quiz where state='live' and checked<? order by checked, pos desc limit ?", [week, Math.max(0, budget - reserve)]);
  await fetchAll(stale.map((q) => q.slug));
  // 절반도 안 모였으면 GenRank가 아직 정리하는 중이다. 확인했다고 적지 않아야 다음에 다시 받는다
  let ready = 0;
  for (const q of stale) if (await full(q.slug, week)) ready++;
  if (stale.length && ready * 2 < stale.length) { console.log(LATE); return; }
  for (const q of stale) { await make(q.slug, q.cat, { ask: true }); await run('update quiz set checked=? where slug=?', [week, q.slug]); }
  // 하루에 살펴보는 새 질문은 24개까지만
  for (let look = 0; need > 0 && budget > 0 && look < 24; ) {
    if (!wait.length) { if (budget < 12) break; wait = await discover(12); budget -= FIELDS.length; if (!wait.length) break; }
    const part = wait.splice(0, Math.min(need + 1, budget)), missing: string[] = [];
    for (const [s] of part) if ((await load(s))[0]?.week !== week) missing.push(s);
    await fetchAll(missing);
    look += part.length;
    let some = false;
    for (const [s] of part) some ||= await full(s, week);
    if (!some && part.length > 1) { console.log(LATE); break; }
    for (const [s, c] of part) {
      if (need <= 0) break;
      const got = (await load(s))[0];
      // GenRank가 더 재지 않는 질문은 올리지 않는다
      if (got?.week !== week) { await run("insert or ignore into quiz(slug,question,title,cat,state,pos,week,checked) values(?,?,?,?,'off',0,?,?)", [s, got?.question ?? '', '', c, got?.week ?? '', week]); continue; }
      if ((await make(s, c, { pos: await top(), ask: true })) === 'live') { need--; await note(); }
      await run('update quiz set checked=? where slug=?', [week, s]);
    }
  }
  await note();
  const old = (await one<{ n: number }>("select count(*) n from quiz where state='live' and checked<?", [week]))!.n;
  console.log(`이번 주 새 퀴즈 ${fresh - Math.max(0, need)}개, 아직 확인하지 못한 퀴즈 ${old}개`);
}

if (cmd === 'weekly') {
  try { await weekly(); } catch (e) { if (!(e instanceof api.Quota)) throw e; console.log(e.message + '. 다음에 이어서 해요'); }
} else if (cmd === 'refresh') {
  const live = await all<Quiz>("select * from quiz where state='live' order by pos desc"), week = await api.latestWeek();
  for (let i = 0; i < live.length; i += 25) await save(await api.results(live.slice(i, i + 25).map((q) => q.slug)));
  for (const q of live) if (await full(q.slug, week)) { await make(q.slug, q.cat, { ask: true }); await run('update quiz set checked=? where slug=?', [week, q.slug]); }
} else if (cmd === 'review') {
  for (const q of await all<Quiz>("select * from quiz where issues is not null order by state")) {
    const raws = await load(q.slug), b = build(raws, q.cat, await known(raws, q.cat, false));
    console.log(`\n${q.slug}  [${q.state === 'held' ? '보류' : '지난 답으로 공개 중'}]\n  ${q.question}\n  ${line(b)}\n  확인할 점: ${b.issues.join(' / ') || '없음'}`);
  }
} else if (cmd === 'approve') {
  const q = await one<Quiz>('select * from quiz where slug=?', [rest[0]]);
  if (!q) throw new Error('그런 퀴즈가 없어요');
  await make(q.slug, q.cat, { pos: q.pos || (await top()), force: true });
} else if (cmd === 'today') {
  const day = kst();
  if (rest[1]) {
    const o = await one<any>('select * from odd where slug=? and name=?', [rest[0], rest.slice(1).join(' ')]);
    if (!o) throw new Error('하나만 빼놓은 답 가운데 그런 것이 없어요');
    await run('insert or replace into day values(?,?,?,?,?,?)', [day, o.slug, o.name, o.ai, o.said, o.week]);
  }
  const t = await pickDay(day);
  console.log(t ? `${day}  ${t.name} / ${t.ai}  (${t.slug})` : '낼 만한 문제가 아직 없어요');
  console.log(`남은 문제 ${(await one<{ n: number }>('select count(*) n from odd o where not exists(select 1 from day d where d.slug=o.slug and d.name=o.name)'))!.n}개`);
} else if (cmd === 'off') {
  await run("update quiz set state='off' where slug=?", [rest[0]]);
} else if (cmd === 'rebuild') {
  const cats = new Map(QUEUE);
  for (const q of await all<Quiz>("select * from quiz where state<>'off'")) await make(q.slug, cats.get(q.slug) ?? q.cat, { pos: q.pos });
} else if (cmd === 'import') {
  const want = new Map(QUEUE), count = opt('count', 40);
  const rows = readFileSync(rest[0], 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => !r.region && want.has(r.slug));
  const week = rows.map((r) => r.week).sort().at(-1);
  const good = rows.filter((r) => r.week === week);
  await save(good.map((r) => ({ slug: r.slug, week: r.week, model: r.model, question: r.question, text: r.text, names: (r.entities ?? []).map((e: any) => ({ id: e.id, name: e.name })) })));
  // 대기열의 앞이 가장 새 퀴즈가 되게 뒤에서부터 올린다
  for (const [s, c] of QUEUE.filter(([s]) => good.some((r) => r.slug === s)).slice(0, count).reverse()) await make(s, c, { pos: await top() });
} else console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 10).join('\n'));

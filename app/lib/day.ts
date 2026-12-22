// 오늘의 한 문제: 다섯 개는 말했는데 하나만 빼놓은 답을 날마다 하나씩 낸다. 모두가 같은 문제를 푼다
import { all, one, run } from './db.ts';

export type Day = { day: string; slug: string; name: string; ai: string; said: string; week: string };

/** 한국 날짜 */
export const kst = (t = Date.now()) => new Date(t + 9 * 3600_000).toISOString().slice(0, 10);

const mix = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** 그날 문제가 없으면 하나 골라 적어 둔다. 안 낸 답, 덜 나온 퀴즈부터 쓰고, 다 냈으면 가장 오래전에 낸 것을 다시 쓴다 */
export async function pickDay(day: string): Promise<Day | null> {
  const has = await one<Day>("select d.* from day d join quiz q on q.slug=d.slug where d.day=? and q.state='live'", [day]);
  if (has) return has;
  const rows = await all<Day & { used: string; times: number }>(
    `select o.*, coalesce((select max(day) from day d where d.slug=o.slug and d.name=o.name), '') used, (select count(*) from day d where d.slug=o.slug) times
     from odd o join quiz q on q.slug=o.slug where q.state='live'`);
  if (!rows.length) return null;
  const o = rows.sort((a, b) => a.used.localeCompare(b.used) || a.times - b.times || mix(day + a.slug + a.name) - mix(day + b.slug + b.name))[0];
  await run("delete from day where day=? and slug in (select slug from quiz where state<>'live')", [day]);
  // 두 사람이 동시에 들어와도 먼저 적힌 문제 하나만 남는다
  await run('insert or ignore into day values(?,?,?,?,?,?)', [day, o.slug, o.name, o.ai, o.said, o.week]);
  return (await one<Day>('select * from day where day=?', [day])) ?? null;
}

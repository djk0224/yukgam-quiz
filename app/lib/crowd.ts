import 'server-only';
import game from '../reports/gaming-pc-best-general-2.json';
import { answersOf, cards, tallies } from './play.ts';
import { GAME, OPEN, type Crowd, type Report } from './report.ts';
import { josa } from './rules.ts';

export const report = game as Report;
const has = (find: string, t: string) => new RegExp(find, 'i').test(t);

/** 게임 보고서: 답변 원문에서 찾은 이름에 사람들이 적은 수를 붙인다. 30명이 되기 전에는 사람 수를 0으로 둔다 */
export async function gameCrowd(): Promise<Crowd & { open: boolean }> {
  const { total, rows } = await tallies(GAME), open = total >= OPEN;
  const known = report.games.map((g) => ({ name: g.name, n: g.ais.length, ais: g.ais, people: open ? Math.min(total, rows.filter((r) => has(g.find, r.name)).reduce((a, r) => a + r.n, 0)) : 0 }));
  const more = open ? rows.filter((r) => r.hit === 0 && r.n >= 3 && !report.games.some((g) => has(g.find, r.name))).map((r) => ({ name: r.name, n: 0, ais: [], people: r.n })) : [];
  return { total, open, rows: [...known.filter((r) => r.people || r.n > 1 || ['롤', '배틀그라운드', '오버워치'].includes(r.name)), ...more] };
}

/** 다른 질문의 1쪽 요약. 30명이 풀면 저절로 열린다 */
export async function summary(slug: string) {
  const q = (await cards()).find((c) => c.slug === slug);
  if (!q || slug === GAME || q.players < OPEN) return null;
  const { rows } = await tallies(slug), list = rows.filter((r) => r.n >= 3).map((r) => ({ name: r.name, people: r.n, n: r.hit }));
  // 사람들은 거의 안 적었는데 AI 세 개 이상이 말한 답
  const only = (await answersOf(slug)).filter(([name, n]) => n >= 3 && !rows.some((r) => r.name === name)).slice(0, 5).map(([name, n]) => ({ name, people: 0, n }));
  const miss = list.find((r) => !r.n), top = list[0];
  const title = miss ? `${josa(miss.name, '을', '를')} 떠올린 사람은 ${miss.people}명인데, AI 여섯 개의 답에는 없었어요`
    : top ? `사람들이 가장 많이 떠올린 ${josa(top.name, '은', '는')} AI ${top.n}개가 말했어요` : '사람들의 답은 넓게 흩어졌어요';
  return { ...q, headline: title, crowd: { total: q.players, rows: [...list.slice(0, 12), ...only] } };
}

/** 목록: 열린 요약과, 곧 열릴 질문 다섯 개 */
export async function shelf() {
  const all = (await cards()).filter((c) => c.slug !== GAME);
  const ready = (await Promise.all(all.filter((c) => c.players >= OPEN).map((c) => summary(c.slug)))).filter((x) => !!x);
  return { ready, soon: all.filter((c) => c.players < OPEN).sort((a, b) => b.players - a.players).slice(0, 5) };
}

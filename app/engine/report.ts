// 보고서에 넣을 숫자를 센다: node engine/report.ts
// 같은 AI 여섯 개가 6주 동안 두 질문에 한 답변을 받아, 어떤 게임이 언제 나왔는지 센다.
// 답변 원문은 저장하지 않고 센 값과 근거로 쓰인 글의 주소만 reports/에 남긴다.
import { writeFileSync } from 'node:fs';
import { ai, SIX } from '../lib/rules.ts';
import { get } from './genrank.ts';
import type { Report } from '../lib/report.ts';

const SLUG = 'gaming-pc-best-general-2', OTHER = 'gaming-best-general-4';
const WEEKS = ['2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'];
// 한글 이름, 영어 이름, 줄임말을 모두 찾는다
const GAMES: Record<string, string> = {
  롤: '(?<!트)(?<!브)(?<!스크)롤(?!링|러|플|백|모델|케이크)|리그 ?오브 ?레전드|league of legends|\\blol\\b',
  배틀그라운드: '배틀그라운드|배그|pubg', 오버워치: '오버워치|overwatch', 발로란트: '발로란트|valorant', 마인크래프트: '마인크래프트|minecraft',
  '잇 테이크 투': '잇 ?테이크 ?(투|2)|it takes two', '리썰 컴퍼니': '리썰|레설|lethal company', '스타듀 밸리': '스타듀|stardew', '스플릿 픽션': '스플릿 ?픽션|split fiction',
  '헬다이버즈 2': '헬다이버|helldivers', '오버쿡드 2': '오버쿡|overcooked', 팰월드: '팰월드|palworld', 발헤임: '발헤임|발하이엠|valheim', 피크: '(?<![가-힣])피크(?![가-힣])|\\bpeak\\b', '딥 락 갤럭틱': '딥 ?락|deep rock', '포털 2': '포털 ?2|portal 2',
};
const VERSUS = ['롤', '배틀그라운드', '오버워치', '발로란트'], COOP = '협동|협력|co-?op', FIGHT = '대전|경쟁|pvp|배틀로얄';
const NOT_GAME = /friend.s pass|^steam$|xbox game pass/i;
const HOST: Record<string, string> = { 'store.steampowered.com': '스팀 상점', 'blog.naver.com': '네이버 블로그', 'reddit.com': '레딧', 'quasarzone.com': '퀘이사존', 'minimap.net': 'Minimap', 'wikitree.co.kr': '위키트리' };

type Said = { text: string; cited: { url: string; title: string }[]; names: string[] };
/** AI가 한 말만 남긴다. 답변 끝의 인용 글 목록과 링크 주소는 뺀다 */
const said = (t: string) => t.replace(/^\s*\[\d+\]\s*\[.*?\]\(https?:\/\/\S*\)?.*$/gm, '').replace(/\]\(https?:\/\/[^)\s]*\)?/g, ']');
const clean = (u: string) => u.replace(/[?&](utm_source|curator_clanid|snr)=[^&]*/g, '');
const has = (find: string, t: string) => new RegExp(find, 'i').test(t);
const times = (find: string, all: Said[]) => all.reduce((n, a) => n + (a.text.match(new RegExp(find, 'gi'))?.length ?? 0), 0);
const host = (u: string) => { const h = new URL(u).host.replace(/^www\./, ''); return HOST[h] ?? h; };

async function load(slug: string) {
  const out: Map<string, Said>[] = [];
  for (const week of WEEKS) {
    const body = await get(`/questions/${slug}/results`, { language: 'ko', week }), six = new Map<string, Said>();
    for (const r of body.responses) {
      const who = ai(r.model_id);
      if (who) six.set(who, { text: said(r.response_text ?? ''), cited: (r.citations ?? []).map((c: any) => ({ url: clean(c.url), title: c.title || c.url })), names: (r.entities ?? []).map((e: any) => e.name) });
    }
    if (six.size !== 6) throw new Error(`${week} ${slug}: AI ${six.size}개의 답만 있어요`);
    out.push(six);
  }
  return out;
}

const F = await load(SLUG), S = await load(OTHER), now = F.at(-1)!, every = F.flatMap((w) => [...w.values()]);
const count = (W: typeof F, name: string) => W.map((w) => [...w.values()].filter((a) => has(GAMES[name], a.text)).length);
/** 그 게임을 협동 게임으로 소개한 AI 수. Gemini는 이름 아래 줄에 설명을 적는다 */
const coop = (name: string) => [...now].filter(([who, a]) => {
  const L = a.text.split('\n');
  return has(COOP, L.flatMap((l, i) => (has(GAMES[name], l) ? L.slice(i, who === 'Gemini' ? i + 4 : i + 1) : [])).join(' '));
}).length;

const cited = new Map<string, { title: string; weeks: Set<number>; now: Set<string> }>();
F.forEach((w, i) => { for (const [who, a] of w) for (const c of a.cited) {
  const x = cited.get(c.url) ?? { title: c.title, weeks: new Set(), now: new Set() };
  x.title = c.title; x.weeks.add(i); if (w === now) x.now.add(who); cited.set(c.url, x);
} });
const urls = [...cited].map(([url, x]) => ({ url, title: x.title, host: host(url), weeks: x.weeks.size, ais: SIX.filter((s) => x.now.has(s)) }));

const report: Report = {
  slug: SLUG, other: OTHER, weeks: WEEKS, answers: every.length,
  games: Object.entries(GAMES).map(([name, find]) => ({ name, find, weeks: count(F, name), ais: SIX.filter((s) => has(find, now.get(s)!.text)), coop: coop(name) })),
  watch: count(S, '롤'),
  words: { coop: times(COOP, every), versus: times(FIGHT, every) },
  ais: SIX.map((who) => {
    const a = now.get(who)!, mine = [...new Set(a.cited.map((c) => c.url))], by = new Map<string, number>();
    for (const u of mine) by.set(host(u), (by.get(host(u)) ?? 0) + 1);
    const top = [...by].sort((x, y) => y[1] - x[1])[0];
    const first = Object.entries(GAMES).map(([n, f]) => [a.text.search(new RegExp(f, 'i')), n] as const).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0])[0][1];
    return { ai: who, first, games: a.names.filter((n) => !NOT_GAME.test(n)).length, versus: F.filter((w) => VERSUS.some((n) => has(GAMES[n], w.get(who)!.text))).length, source: top ? { host: top[0], n: top[1], rest: mine.length - top[1] } : null };
  }),
  cited: { total: urls.length, again: urls.filter((u) => u.weeks >= 4).sort((a, b) => b.weeks - a.weeks || (a.url < b.url ? -1 : 1)), now: urls.filter((u) => u.ais.length).sort((a, b) => b.ais.length - a.ais.length || a.host.localeCompare(b.host, 'ko')) },
  people: [...now.values()].filter((a) => /\d ?(인|명)/.test(a.text)).length,
  free: [...now.values()].filter((a) => a.text.includes('무료')).length,
  coopTitles: urls.filter((u) => u.ais.length && has(COOP, u.title)).length,
};
// 보고서의 문장이 숫자와 어긋나면 저장하지 않는다
const g = (n: string) => report.games.find((x) => x.name === n)!;
const lost = VERSUS.slice(0, 3).flatMap((n) => [...g(n).ais, ...urls.filter((u) => u.ais.length && has(GAMES[n], u.title)).map((u) => u.url)]);
if (lost.length || report.people !== 6 || !report.cited.again.some((u) => u.host === '네이버 블로그')) throw new Error(`보고서 문장을 다시 써야 해요: ${lost.join(', ')} / 인원수 ${report.people}`);
writeFileSync(new URL(`../reports/${SLUG}.json`, import.meta.url), JSON.stringify(report, null, 1) + '\n');
console.log('롤', g('롤').weeks, '| e스포츠', report.watch, '| 협동', report.words.coop, '대전', report.words.versus, '| 인용', report.cited.total, '이번 주', report.cited.now.length, '되풀이', report.cited.again.map((u) => u.weeks), '| 제목에 협동', report.coopTitles, '무료', report.free);
console.log('대전 게임이 나온 주', report.ais.map((a) => `${a.ai} ${a.versus}`).join(', '));
console.log('두 개 이상', report.games.filter((x) => x.ais.length > 1).map((x) => `${x.name} ${x.ais.length}/${x.coop}`).join(', '));

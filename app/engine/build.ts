// AI 여섯 개의 답을 퀴즈 하나로 바꾼다: 이름 합치기 → 걸러 내기 → 거품 고르기 → 이상한 점 찾기
import { readFileSync } from 'node:fs';
import { ai, common, norm, sound, type Answer } from '../lib/rules.ts';
import type { Raw } from './genrank.ts';

type Names = Record<string, Record<string, string[]>>;
// 주제나 질문별로 같은 답으로 볼 표기를 적어 둔 사전
export const NAMES: Names = JSON.parse(readFileSync(new URL('./names.json', import.meta.url), 'utf8'));
// 답이 아닌데 이름으로 뽑힌 것. '*'는 모든 질문에서 뺀다
const DROP: Record<string, string[]> = JSON.parse(readFileSync(new URL('./drop.json', import.meta.url), 'utf8'));

export type Built = { answers: Answer[]; extras: Answer[]; issues: string[]; fit: boolean; latin: string[]; odd: Odd[] };
/** 다섯 개는 말했는데 하나만 빼놓은 답 */
export type Odd = { name: string; ai: string; said: string[] };

const plain = (s: string) => s.replace(/\s*[（(][^)）]*[)）]\s*$/, '').replace(/^[〈《<'"‘“「『]+|[〉》>'"’”」』]+$/g, '').trim();
const inside = (s: string) => [...s.matchAll(/[（(]([^)）]+)[)）]/g)].map((m) => m[1].split(/[,，/]/)[0].trim());
const hangul = (s: string) => /[가-힣]/.test(s);

export function build(raws: Raw[], cat: string, known: Map<string, string[]> = new Map()): Built {
  const slug = raws[0].slug, question = norm(raws[0].question), issues: string[] = [];
  const back = new Map<string, string>();
  for (const scope of [NAMES[cat], NAMES[slug]])
    for (const [name, al] of Object.entries(scope ?? {})) for (const a of [name, ...al]) back.set(norm(a), name);
  const drop = new Set([...DROP['*'], ...(DROP[slug] ?? [])].map(norm));

  // 답 하나 = 말한 AI들 + 지금까지 나온 표기들
  const items = new Map<string, { by: Set<string>; also: Set<string> }>();
  const seen = new Set<string>(), said = new Map<string, string[]>();
  for (const r of raws) {
    const who = ai(r.model);
    if (!who) continue;
    seen.add(who);
    for (const e of r.names) {
      const base = plain(e.name) || e.name, k = norm(base), other = known.get(e.id) ?? [];
      if (!k || drop.has(k) || drop.has(norm(e.name)) || question.includes(k)) continue;
      let name = [e.name, base, ...inside(e.name), ...other].map((x) => back.get(norm(x))).find(Boolean);
      // 영어 이름은 GenRank가 아는 한글 표기로 바꾼다
      if (!name) name = hangul(base) ? base : other.find((x) => hangul(x) && x.length <= 14) ?? inside(e.name).find(hangul) ?? base;
      if (drop.has(norm(name))) continue;
      back.set(k, name); if (!back.has(norm(name))) back.set(norm(name), name);
      name = back.get(norm(name))!;
      const it = items.get(name) ?? { by: new Set<string>(), also: new Set<string>() };
      it.by.add(who);
      said.set(who, [...new Set([...(said.get(who) ?? []), name])]);
      for (const x of [e.name, base, ...inside(e.name).filter((x) => x.length > 1), ...other.slice(0, 12), ...((NAMES[slug]?.[name] ?? NAMES[cat]?.[name]) ?? [])]) it.also.add(norm(x));
      items.set(name, it);
    }
  }
  if (seen.size < 6) issues.push(`답한 AI가 ${seen.size}개뿐`);

  const list = [...items].map(([name, v]): Answer => [name, v.by.size, [...v.also].filter((a) => a && a !== norm(name) && !common(a, raws[0].question))]).sort((a, b) => b[1] - a[1]);
  // 거품은 AI 두 개 이상이 말한 답. 12개를 넘으면 세 개 이상, 그래도 많으면 네 개 이상이 말한 답만
  const size = (n: number) => list.filter((a) => a[1] >= n).length;
  let floor = size(2) > 12 ? 3 : 2;
  while (size(floor) > 14 && size(floor + 1) >= 5) floor++;
  const answers = list.filter((a) => a[1] >= floor), extras = list.filter((a) => a[1] < floor);

  // 한 표기가 두 답에 걸리면 더 많이 말한 쪽만 갖는다
  const owner = new Map(list.map((a) => [norm(a[0]), a[0]]));
  for (const a of list) a[2] = a[2].filter((x) => { const o = owner.get(x); if (o && o !== a[0]) return false; owner.set(x, a[0]); return true; }).sort();

  const keys = answers.map((a) => norm(a[0]));
  const sure = (name: string) => !!(NAMES[slug]?.[name] ?? NAMES[cat]?.[name]);
  answers.forEach(([name], i) => {
    if (sure(name)) return;
    if (name.length > 16 || name.split(' ').length > 4) issues.push(`이름이 길어요: ${name}`);
    if (!hangul(name) && (/ /.test(name) || norm(name).length > 10)) issues.push(`한글 표기가 없어요: ${name}`);
    keys.forEach((k, j) => { if (i !== j && keys[i].length > 1 && k.includes(keys[i]) && !sure(answers[j][0])) issues.push(`같은 답일 수 있어요: ${name} / ${answers[j][0]}`); });
  });
  const fit = answers.length >= 5 && answers.length <= 14 && answers[0][1] >= 4;
  if (!fit) issues.push(`답이 잘 모이지 않아요: 거품 ${answers.length}개, 가장 많이 말한 AI ${answers[0]?.[1] ?? 0}개`);
  // 한글 표기를 GenRank에 물어볼 답
  const latin = answers.filter(([n]) => !hangul(n) && !sure(n)).map(([n]) => n);

  // GenRank가 이름으로 뽑지 않았어도 글에는 나온 답이 있다. 받은 글에서 한 번 더 찾아 정말 없을 때만 남긴다
  const odd: Odd[] = [];
  if (seen.size === 6) for (const [name, n, also] of answers) if (n === 5) {
    const who = [...seen].find((w) => !said.get(w)?.includes(name))!, text = raws.find((r) => ai(r.model) === who)?.text ?? '', body = norm(text), rest = said.get(who) ?? [];
    if (body.length < 80 || rest.length < 2) continue;
    // '제주 흑돼지'처럼 첫 낱말만 적은 것도 말한 것으로 본다
    const forms = [norm(name), ...also, norm(name.split(' ')[0])].filter((x) => x.length > 1);
    if (!forms.some((x) => body.includes(x) || sound(body).includes(sound(x)))) odd.push({ name, ai: who, said: [...rest.filter(hangul), ...rest.filter((x) => !hangul(x))].slice(0, 3) });
  }
  return { answers, extras, issues, fit, latin, odd };
}

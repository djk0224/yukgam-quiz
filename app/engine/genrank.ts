// GenRank API v2. 분당 10건을 넘기지 않고, 하루에 쓸 수 있는 수가 바닥나면 멈춘다
import { readFileSync, existsSync } from 'node:fs';

const BASE = 'https://www.genrank.com/api/v2';
const GAP = 6300;
let last = 0;
export let left = Infinity;

function key() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY;
  for (const f of ['.env', '../.env'])
    if (existsSync(f)) {
      const m = readFileSync(f, 'utf8').match(/^GENRANK_API_KEY=(.+)$/m);
      if (m) return m[1].trim();
    }
  throw new Error('GENRANK_API_KEY가 없어요. .env에 넣어 주세요');
}

export class Quota extends Error {}

export async function get(path: string, params: Record<string, string> = {}) {
  await new Promise((r) => setTimeout(r, Math.max(0, last + GAP - Date.now())));
  last = Date.now();
  const r = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${key()}`, 'User-Agent': 'genrank-contest-client/0.1' },
    signal: AbortSignal.timeout(60000),
  });
  const quota = r.headers.get('X-Quota-Remaining');
  if (quota !== null) left = Number(quota);
  if (r.status === 429) throw new Quota('GenRank에서 오늘 받을 수 있는 수를 다 썼어요');
  if (!r.ok) throw new Error(`GenRank 응답 ${r.status}: ${path}`);
  return r.json();
}

/** 측정이 끝난 가장 최근 주 */
export async function latestWeek(): Promise<string> {
  const { runs } = await get('/runs', { language: 'ko' });
  const done = runs.filter((r: any) => r.status === 'completed' && r.scope === 'national');
  if (!done.length) throw new Error('측정이 끝난 주가 없어요');
  return done.map((r: any) => r.week_start as string).sort().at(-1)!;
}

export type Raw = { slug: string; week: string; model: string; question: string; names: { id: string; name: string }[]; text?: string };

/** 질문 최대 50개의 답을 한 번에 받는다. 한도에서는 질문 수만큼 빠진다 */
export async function results(slugs: string[]): Promise<Raw[]> {
  const body = await get('/questions/results', { language: 'ko', slugs: slugs.join(',') });
  return body.results.flatMap((r: any) =>
    r.responses.map((a: any) => ({
      slug: r.question.slug,
      week: a.week_start ?? r.week_start,
      model: a.model_id,
      question: r.question.text,
      text: a.response_text ?? a.text ?? '',
      names: (a.entities ?? []).map((e: any) => ({ id: e.id, name: e.name })),
    })),
  );
}

export async function aliases(id: string): Promise<string[]> {
  const body = await get(`/entities/${id}`, { language: 'ko' });
  return body.entity?.aliases ?? [];
}

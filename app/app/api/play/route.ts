import { act, type Ask } from '@/lib/play';

// 한 곳에서 너무 빨리 부르는 것만 막는다. 주소는 메모리에만 잠깐 두고 저장하지 않는다
const seen = new Map<string, { n: number; till: number }>();
function busy(who: string) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.till < now) seen.delete(k);
  const s = seen.get(who);
  if (!s || s.till < now) { seen.set(who, { n: 1, till: now + 60000 }); return false; }
  return ++s.n > 90;
}

export async function POST(req: Request) {
  if (busy(req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local')) return Response.json({ error: '잠깐 쉬었다가 다시 적어 주세요' }, { status: 429 });
  let ask: Ask;
  try { ask = await req.json(); } catch { return Response.json({ error: '새로고침한 뒤 다시 적어 주세요' }, { status: 400 }); }
  const ok = ['guess', 'reveal', 'resume'].includes(ask?.do) && (ask.play === undefined || typeof ask.play === 'string') && (ask.text === undefined || typeof ask.text === 'string') && (ask.edition === undefined || Number.isInteger(ask.edition)) && (ask.play !== undefined || ask.edition !== undefined);
  if (!ok) return Response.json({ error: '새로고침한 뒤 다시 적어 주세요' }, { status: 400 });
  const v = await act(ask);
  return v ? Response.json(v) : Response.json({ error: '퀴즈를 불러오지 못했어요. 새로고침해 주세요' }, { status: 404 });
}

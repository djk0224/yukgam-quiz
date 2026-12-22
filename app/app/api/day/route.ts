import { tell } from '@/lib/play';
import { SIX } from '@/lib/rules';

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!/^\d{4}-\d\d-\d\d$/.test(b?.day) || !SIX.includes(b?.pick)) return Response.json({ error: '새로고침한 뒤 다시 골라 주세요' }, { status: 400 });
  const t = await tell(b.day, b.pick);
  return t ? Response.json(t) : Response.json({ error: '문제가 바뀌었어요. 새로고침해 주세요' }, { status: 404 });
}

// 서버에서 사이트와 함께 돈다. 매일 한국 시각 오전 6시 20분에 새로 나온 답을 받고, 저장소를 요일별로 복사해 둔다
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { run } from '../lib/db.ts';

const DAY = 86400_000, AT = (21 * 60 + 20) * 60_000; // 21:20 UTC
for (;;) {
  await new Promise((r) => setTimeout(r, ((AT - (Date.now() % DAY) + DAY) % DAY) || DAY));
  const r = spawnSync(process.execPath, ['engine/run.ts', 'weekly'], { stdio: 'inherit', timeout: 3600_000 });
  if (r.status) console.error('퀴즈 갱신이 끝까지 되지 않았어요. 내일 다시 해요');
  if (!process.env.DATABASE_URL) try {
    const file = `data/backup/${new Date().getUTCDay()}.db`;
    mkdirSync('data/backup', { recursive: true }); rmSync(file, { force: true });
    await run(`vacuum into '${file}'`);
  } catch (e) { console.error('저장소를 복사하지 못했어요', e); }
}

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
const load = (f: string) => readFile(join(process.cwd(), 'assets', f));
const png = async (f: string) => `data:image/png;base64,${(await load(f)).toString('base64')}`;

/** 링크를 보냈을 때 나오는 그림. 답은 넣지 않는다 */
export async function shareCard(title: string) {
  const [font, logo, foam] = await Promise.all([load('Pretendard-Bold.otf'), png('logo.png'), png('foam.png')]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', fontFamily: 'P', color: '#17181d', background: 'linear-gradient(180deg,#9bd0f0 0%,#b9dff4 42%,#d3ebf7 74%,#e6f3f9 100%)' }}>
        <img src={foam} width={1200} height={400} style={{ position: 'absolute', left: 0, bottom: -28 }} />
        <img src={logo} width={202} height={56} style={{ marginTop: 44 }} />
        <div style={{ display: 'flex', marginTop: 26, padding: '0 70px', fontSize: title.length > 20 ? 62 : 76, lineHeight: 1.22, letterSpacing: '-0.03em', textAlign: 'center', wordBreak: 'keep-all' }}>{title}</div>
        <div style={{ display: 'flex', marginTop: 14, fontSize: 32, color: '#2f4550' }}>AI 여섯 개는 뭐라고 했을까?</div>
      </div>
    ),
    { ...size, headers: { 'cache-control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800' }, fonts: [{ name: 'P', data: font, weight: 700 }] },
  );
}

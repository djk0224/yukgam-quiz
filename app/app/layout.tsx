import type { Metadata, Viewport } from 'next';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/nanum-pen-script/400.css';
import './site.css';
import './parts.css';
import './next.css';
import { Setup } from './setup';

export const SITE = process.env.SITE_URL || 'http://localhost:3000';
const about = 'ChatGPT, Claude, Gemini와 네이버, 구글의 AI까지 여섯 개가 같은 질문을 받았어요. AI들이 많이 말한 답을 맞혀 보세요.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: '육감퀴즈 - AI 여섯 개는 뭐라고 했을까?', template: '%s | 육감퀴즈' },
  description: about,
  openGraph: { siteName: '육감퀴즈', locale: 'ko_KR', type: 'website', title: '육감퀴즈 - AI 여섯 개는 뭐라고 했을까?', description: about },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#9bd0f0' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body><Setup>{children}</Setup></body>
    </html>
  );
}

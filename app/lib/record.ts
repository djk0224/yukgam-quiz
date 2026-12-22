'use client';
// 이 브라우저에만 남는 기록: 푼 퀴즈의 점수와, 이어서 풀 번호
type Record_ = { solved: Record<string, { got: number; of: number }>; plays: Record<string, string> };
const KEY = 'six-quiz';
export function read(): Record_ {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? ''); return { solved: r.solved ?? {}, plays: r.plays ?? {} }; } catch { return { solved: {}, plays: {} }; }
}
export function write(change: (r: Record_) => void) {
  const r = read(); change(r);
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* 저장을 막아 둔 브라우저에서는 기록 없이 푼다 */ }
}
export const week = (w: string) => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일 주`; };

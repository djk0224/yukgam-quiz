export const week = (w: string) => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일 주`; };

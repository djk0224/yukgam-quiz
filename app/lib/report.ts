export type Cited = { url: string; title: string; host: string; weeks: number; ais: string[] };
/** engine/report.ts가 답변 원문에서 센 값 */
export type Report = {
  slug: string; other: string; weeks: string[]; answers: number;
  games: { name: string; find: string; weeks: number[]; ais: string[]; coop: number }[];
  watch: number[];
  words: { coop: number; versus: number };
  ais: { ai: string; first: string; games: number; versus: number; source: { host: string; n: number; rest: number } | null }[];
  cited: { total: number; again: Cited[]; now: Cited[] };
  people: number; free: number; coopTitles: number;
};
/** 표의 한 줄. ais가 없으면 어느 AI가 말했는지는 비워 둔다 */
export type Row = { name: string; people: number; n: number; ais?: string[] };
export type Crowd = { total: number; rows: Row[] };
/** 이만큼 풀어야 사람들의 답을 보고서에 넣는다 */
export const OPEN = 30;
export const GAME = 'gaming-pc-best-general-2';
export const GAME_TITLE = 'AI는 롤을 하는 게임이 아니라 보는 게임으로 추천해요';

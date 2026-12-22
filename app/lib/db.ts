import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';

// 이 PC에서는 파일 하나, 배포하면 DATABASE_URL의 원격 저장소를 쓴다
const g = globalThis as unknown as { quizDb?: Promise<Client> };

const TABLES = [
  // GenRank에서 받은 답의 이름만. 답변 원문은 저장하지 않는다
  `create table if not exists raw(slug text, week text, model text, question text, names text, primary key(slug, week, model))`,
  `create table if not exists alias(entity text primary key, names text)`,
  // state: live 공개, held 확인 필요, off 내림
  `create table if not exists quiz(slug text primary key, question text, title text, cat text, state text, pos integer, edition integer, week text, issues text, players integer default 0, checked text default '')`,
  `create table if not exists edition(id integer primary key autoincrement, slug text, week text, answers text, extras text, made text)`,
  `create table if not exists play(id text primary key, slug text, edition integer, found text, tips text, tries text, miss integer, over integer, counted integer, at text)`,
  `create table if not exists tally(slug text, key text, name text, hit integer, n integer, primary key(slug, key))`,
  // 다섯 개는 말했는데 하나만 빼놓은 답. 답변 글에서도 안 나온 것만 넣는다. said: 그 AI가 말한 다른 답
  `create table if not exists odd(slug text, name text, ai text, said text, week text, primary key(slug, name))`,
  `create table if not exists day(day text primary key, slug text, name text, ai text, said text, week text)`,
  `create index if not exists quiz_pos on quiz(state, pos)`,
];

async function open() {
  const url = process.env.DATABASE_URL || 'file:data/quiz.db';
  if (url.startsWith('file:data/')) mkdirSync('data', { recursive: true });
  const c = createClient({ url, authToken: process.env.DATABASE_TOKEN, timeout: 5000 });
  // 사이트가 읽는 동안에도 엔진이 퀴즈를 고칠 수 있게 한다
  if (url.startsWith('file:')) await c.execute('pragma journal_mode=wal');
  await c.batch(TABLES, 'write');
  return c;
}
// 한 번 못 열었다고 계속 실패하지 않게, 다음에 다시 연다
export const db = () => (g.quizDb ??= open().catch((e) => { g.quizDb = undefined; throw e; }));

export const one = async <T>(sql: string, args: (string | number | null)[] = []) =>
  (await (await db()).execute({ sql, args })).rows[0] as unknown as T | undefined;
export const all = async <T>(sql: string, args: (string | number | null)[] = []) =>
  (await (await db()).execute({ sql, args })).rows as unknown as T[];
export const run = async (sql: string, args: (string | number | null)[] = []) => (await db()).execute({ sql, args });

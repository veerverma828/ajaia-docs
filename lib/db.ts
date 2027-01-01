import { SCHEMA, seed } from './schema';

export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  let query: Query;
  let exec: (sql: string) => Promise<unknown>;

  if (url) {
    const { Pool } = (await import('pg')).default;
    const pool = new Pool({ connectionString: url, max: 5 });
    query = async <T>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows as T[];
    exec = (sql) => pool.query(sql);
  } else {
    if (process.env.VERCEL) throw new Error('DATABASE_URL is required in production');
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR ?? './.data/pglite';
    if (!dir.startsWith('memory://')) (await import('node:fs')).mkdirSync(dir, { recursive: true });
    const lite = new PGlite(dir);
    query = async <T>(sql: string, params: unknown[] = []) => (await lite.query(sql, params)).rows as T[];
    exec = (sql) => lite.exec(sql);
  }

  await exec(SCHEMA);
  await seed(query);
  return query;
}

// Cached on globalThis so dev hot reload does not open the database twice.
const store = globalThis as unknown as { db?: Promise<Query> };

export const query: Query = async (sql, params) => {
  store.db ??= connect().catch((error) => {
    store.db = undefined;
    throw error;
  });
  return (await store.db)(sql, params);
};

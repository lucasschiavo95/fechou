import 'server-only';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { SCHEMA } from './schema';

type Rows<T> = { rows: T[] };
type Runner = {
  query: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<Rows<T>>;
  exec: (sql: string) => Promise<unknown>;
};

const g = globalThis as unknown as { __fechouDb?: Promise<Runner> };

async function abrir(): Promise<Runner> {
  const url = process.env.DATABASE_URL;
  let r: Runner;
  if (url) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url, max: 5 });
    r = {
      query: async (text, params) => (await pool.query(text, params as unknown[])) as never,
      exec: (sql) => pool.query(sql),
    };
  } else {
    if (process.env.NODE_ENV === 'production') {
      console.warn('DATABASE_URL não definido: usando banco local em .data/, que não serve para produção.');
    }
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR || join(process.cwd(), '.data', 'pglite');
    mkdirSync(dir, { recursive: true });
    const lite = new PGlite(dir);
    r = {
      query: async (text, params) => lite.query(text, params as unknown[]) as never,
      exec: (sql) => lite.exec(sql),
    };
  }
  await r.exec(SCHEMA);
  return r;
}

function runner() {
  if (!g.__fechouDb) {
    g.__fechouDb = abrir().catch((e) => {
      g.__fechouDb = undefined;
      throw e;
    });
  }
  return g.__fechouDb;
}

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await runner();
  return (await r.query<T>(text, params)).rows;
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(text, params))[0] ?? null;
}

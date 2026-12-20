import 'server-only';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { MIGRACOES } from './schema';

type Rows<T> = { rows: T[] };
type Runner = {
  query: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<Rows<T>>;
  exec: (sql: string) => Promise<unknown>;
};

// Roda dentro de uma transação. A trava impede que dois servidores subindo juntos apliquem a mesma versão.
async function migrar(tx: Runner) {
  await tx.query('select pg_advisory_xact_lock(4202512)');
  await tx.exec('create table if not exists migracoes (versao integer primary key, aplicada_em timestamptz not null default now())');
  const atual = (await tx.query<{ v: number }>('select coalesce(max(versao), 0)::int as v from migracoes')).rows[0].v;
  for (let i = atual; i < MIGRACOES.length; i++) {
    await tx.exec(MIGRACOES[i]);
    await tx.query('insert into migracoes (versao) values ($1)', [i + 1]);
    console.log(`Banco atualizado para a versão ${i + 1}.`);
  }
}

const g = globalThis as unknown as { __fechouDb?: Promise<Runner> };

// A integração do Neon na Vercel cria DATABASE_URL; alguns modelos usam POSTGRES_URL. Se o banco foi ligado
// com um nome de conexão (prefixo), a variável vira NOME_DATABASE_URL: aceita essa também.
export function urlDoBanco(): string | undefined {
  const env = process.env;
  if (env.DATABASE_URL || env.POSTGRES_URL) return env.DATABASE_URL || env.POSTGRES_URL;
  const k = Object.keys(env).sort().find((n) => /_(DATABASE_URL|POSTGRES_URL)$/.test(n) && env[n]);
  return k ? env[k] : undefined;
}

// Só os nomes das variáveis que parecem de banco, nunca os valores. Ajuda a ver o que a Vercel entregou.
export function nomesDeBanco(): string[] {
  return Object.keys(process.env).filter((n) => /DATABASE|POSTGRES|^PG|NEON/.test(n)).sort();
}

async function abrir(): Promise<Runner> {
  const url = urlDoBanco();
  let r: Runner;
  if (!url && process.env.VERCEL) {
    throw new Error('Falta o banco de dados: crie um Postgres (Neon) em Storage na Vercel ou defina DATABASE_URL, e publique de novo.');
  }
  if (url) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
    // O Neon fecha conexões paradas; sem isto, o erro numa conexão ociosa derrubaria o servidor.
    pool.on('error', (e) => console.error('Conexão com o banco caiu (o app abre outra):', e.message));
    r = {
      query: async (text, params) => (await pool.query(text, params as unknown[])) as never,
      exec: (sql) => pool.query(sql),
    };
    const c = await pool.connect();
    try {
      await c.query('begin');
      await migrar({ query: async (text, params) => (await c.query(text, params as unknown[])) as never, exec: (sql) => c.query(sql) });
      await c.query('commit');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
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
    await lite.transaction((tx) => migrar({ query: async (text, params) => tx.query(text, params as unknown[]) as never, exec: (sql) => tx.exec(sql) }));
  }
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

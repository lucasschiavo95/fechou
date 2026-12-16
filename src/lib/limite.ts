import 'server-only';
import { headers } from 'next/headers';
import { one, q } from './db';

// Limite de tentativas guardado no banco: funciona mesmo com vários servidores (como na Vercel).

export async function ipCliente() {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'local';
  return ip.trim().slice(0, 64);
}

export async function contar(chave: string, segundos: number) {
  const r = await one<{ n: number }>(
    `select count(*)::int as n from tentativas where chave = $1 and criado_em > now() - $2::int * interval '1 second'`,
    [chave, segundos],
  );
  return r?.n ?? 0;
}

export async function anotar(chave: string) {
  await q('insert into tentativas (chave) values ($1)', [chave]);
  if (Math.random() < 0.02) await q(`delete from tentativas where criado_em < now() - interval '2 days'`);
}

// Anota a tentativa e diz se ela ainda cabe no limite.
export async function permitir(chave: string, max: number, segundos: number) {
  await anotar(chave);
  return (await contar(chave, segundos)) <= max;
}

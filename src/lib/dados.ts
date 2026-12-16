import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { one, q } from './db';
import { limparItens, type Orcamento, type Perfil } from './orc';

const COLS =
  'id, numero, token, cliente, tel, itens, desconto, sinal, validade, agenda, endereco, obs, status, criado_em, visto_em, aprovado_em, sinal_pago_em, pago_em, avisou_pagamento_em';

function normalizar(r: Record<string, unknown>): Orcamento {
  const itens = typeof r.itens === 'string' ? JSON.parse(r.itens) : r.itens;
  return { ...(r as unknown as Orcamento), itens: limparItens(itens), desconto: Number(r.desconto) || 0, sinal: Number(r.sinal) || 0, validade: Number(r.validade) || 0, numero: Number(r.numero) };
}

export async function listarOrcamentos(usuarioId: string) {
  const rows = await q(`select ${COLS} from orcamentos where usuario_id = $1 order by criado_em desc limit 500`, [usuarioId]);
  return rows.map(normalizar);
}

export async function buscarOrcamento(usuarioId: string, id: string) {
  const r = await one(`select ${COLS} from orcamentos where usuario_id = $1 and id = $2`, [usuarioId, id]);
  return r ? normalizar(r) : null;
}

export async function buscarPorToken(token: string) {
  const r = await one<Record<string, unknown>>(`select ${COLS}, usuario_id from orcamentos where token = $1`, [token]);
  if (!r) return null;
  const dono = await one<Perfil>(
    'select id, email, nome, prof, whats, cidade, pix_tipo, pix_chave, pix_nome, cor, validade from usuarios where id = $1',
    [r.usuario_id],
  );
  return dono ? { orc: normalizar(r), dono } : null;
}

export type Evento = { tipo: string; texto: string; criado_em: Date };

export async function eventos(orcamentoId: string) {
  return q<Evento>('select tipo, texto, criado_em from eventos where orcamento_id = $1 order by criado_em desc limit 50', [orcamentoId]);
}

export async function registrar(orcamentoId: string, tipo: string, texto = '') {
  await q('insert into eventos (id, orcamento_id, tipo, texto) values ($1, $2, $3, $4)', [randomUUID(), orcamentoId, tipo, texto.slice(0, 1000)]);
}

export const novoId = () => randomUUID();
export const novoToken = () => randomBytes(16).toString('base64url');

export async function origem() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

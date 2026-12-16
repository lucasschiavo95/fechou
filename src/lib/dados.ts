import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { one, q } from './db';
import { limparItens, type Orcamento, type Perfil } from './orc';

const COLS =
  'id, numero, token, cliente, tel, itens, desconto, sinal, validade, agenda, endereco, obs, status, criado_em, visto_em, aprovado_em, sinal_pago_em, pago_em, avisou_pagamento_em, confirmado_em';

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

// Serviços com data a partir de `desde` (texto "AAAA-MM-DD") e aprovados ainda sem data.
export async function orcamentosDaAgenda(usuarioId: string, desde: string) {
  const rows = await q(
    `select ${COLS} from orcamentos
      where usuario_id = $1 and status <> 'recusado'
        and ((agenda <> '' and agenda >= $2) or (agenda = '' and status = 'aprovado'))
      order by agenda, numero limit 500`,
    [usuarioId, desde],
  );
  return rows.map(normalizar);
}

// Outros serviços marcados no mesmo dia, para o editor avisar de choque de horário.
export async function marcadosNoDia(usuarioId: string, dia: string, exceto: string | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return [];
  return q<{ id: string; agenda: string; cliente: string; numero: number }>(
    `select id, agenda, cliente, numero from orcamentos
      where usuario_id = $1 and status <> 'recusado' and agenda like $2 and id <> $3
      order by agenda limit 20`,
    [usuarioId, dia + 'T%', exceto || ''],
  );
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

// Orçamentos que tiveram qualquer movimento no ano (criado, aprovado, sinal ou pagamento), no horário de Brasília.
export async function orcamentosDoAno(usuarioId: string, ano: number) {
  const ini = `${ano}-01-01T00:00:00-03:00`;
  const fim = `${ano + 1}-01-01T00:00:00-03:00`;
  const rows = await q(
    `select ${COLS} from orcamentos where usuario_id = $1 and (
       (criado_em >= $2 and criado_em < $3) or (aprovado_em >= $2 and aprovado_em < $3) or
       (sinal_pago_em >= $2 and sinal_pago_em < $3) or (pago_em >= $2 and pago_em < $3))`,
    [usuarioId, ini, fim],
  );
  return rows.map(normalizar);
}

// Anos com algum orçamento, do mais novo ao mais antigo.
export async function anosComMovimento(usuarioId: string) {
  const r = await q<{ ano: number }>(
    `select distinct extract(year from (d at time zone 'America/Sao_Paulo'))::int as ano
       from orcamentos, unnest(array[criado_em, pago_em, sinal_pago_em]) as d
      where usuario_id = $1 and d is not null order by ano desc`,
    [usuarioId],
  );
  return r.map((x) => Number(x.ano));
}

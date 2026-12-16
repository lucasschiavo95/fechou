'use server';
import { revalidatePath } from 'next/cache';
import { q } from '@/lib/db';
import { buscarPorToken, registrar } from '@/lib/dados';
import { vencido } from '@/lib/orc';

// Ações do cliente: só valem para quem tem o link (o token), sem login.

export async function aprovar(token: string) {
  const r = await buscarPorToken(token);
  if (!r) return;
  const { orc } = r;
  if ((orc.status !== 'aberto' && orc.status !== 'ajuste') || vencido(orc)) return;
  await q(`update orcamentos set status='aprovado', aprovado_em=now(), atualizado_em=now() where id=$1 and status in ('aberto','ajuste')`, [orc.id]);
  await registrar(orc.id, 'aprovado');
  revalidatePath(`/o/${token}`);
}

export type EstadoAjuste = { ok?: boolean; erro?: string };

export async function pedirAjuste(token: string, _: EstadoAjuste, f: FormData): Promise<EstadoAjuste> {
  const texto = String(f.get('texto') || '').trim().slice(0, 1000);
  if (!texto) return { erro: 'Escreva o que você gostaria de mudar.' };
  const r = await buscarPorToken(token);
  if (!r || r.orc.status === 'pago' || r.orc.status === 'recusado') return { erro: 'Este orçamento não aceita mais pedidos de ajuste.' };
  await q(`update orcamentos set status = case when status = 'aprovado' then status else 'ajuste' end, atualizado_em=now() where id=$1`, [r.orc.id]);
  await registrar(r.orc.id, 'ajuste', texto);
  revalidatePath(`/o/${token}`);
  return { ok: true };
}

export async function avisarPagamento(token: string) {
  const r = await buscarPorToken(token);
  if (!r || r.orc.status === 'pago') return;
  await q('update orcamentos set avisou_pagamento_em=now() where id=$1', [r.orc.id]);
  await registrar(r.orc.id, 'avisou_pagamento');
  revalidatePath(`/o/${token}`);
}

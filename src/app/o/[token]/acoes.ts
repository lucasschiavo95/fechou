'use server';
import { revalidatePath } from 'next/cache';
import { q } from '@/lib/db';
import { buscarPorToken, registrar } from '@/lib/dados';
import { avisarDono } from '@/lib/avisos';
import { permitir } from '@/lib/limite';
import { vencido } from '@/lib/orc';

// Ações do cliente: só valem para quem tem o link (o token), sem login.

export async function aprovar(token: string) {
  const r = await buscarPorToken(token);
  if (!r) return;
  const { orc } = r;
  if ((orc.status !== 'aberto' && orc.status !== 'ajuste') || vencido(orc)) return;
  const mudou = await q(`update orcamentos set status='aprovado', aprovado_em=now(), atualizado_em=now() where id=$1 and status in ('aberto','ajuste') returning id`, [orc.id]);
  if (!mudou.length) return; // dois toques seguidos: só o primeiro conta
  await registrar(orc.id, 'aprovado');
  await avisarDono(r.dono.id, orc, 'aprovado');
  revalidatePath(`/o/${token}`);
}

export type EstadoAjuste = { ok?: boolean; erro?: string };

export async function pedirAjuste(token: string, _: EstadoAjuste, f: FormData): Promise<EstadoAjuste> {
  const texto = String(f.get('texto') || '').trim().slice(0, 1000);
  if (!texto) return { erro: 'Escreva o que você gostaria de mudar.' };
  const r = await buscarPorToken(token);
  if (!r || r.orc.status === 'pago' || r.orc.status === 'recusado') return { erro: 'Este orçamento não aceita mais pedidos de ajuste.' };
  if (!(await permitir(`ajuste:${r.orc.id}`, 5, 3600))) return { erro: 'Você já mandou vários pedidos agora há pouco. Se precisar de mais alguma coisa, fale pelo WhatsApp.' };
  await q(`update orcamentos set status = case when status = 'aprovado' then status else 'ajuste' end, atualizado_em=now() where id=$1`, [r.orc.id]);
  await registrar(r.orc.id, 'ajuste', texto);
  await avisarDono(r.dono.id, r.orc, 'ajuste', texto);
  revalidatePath(`/o/${token}`);
  return { ok: true };
}

export async function avisarPagamento(token: string) {
  const r = await buscarPorToken(token);
  if (!r || r.orc.status === 'pago') return;
  // Apertar de novo logo em seguida não gera outro aviso; e no máximo 5 avisos por dia.
  const ultimo = r.orc.avisou_pagamento_em ? new Date(r.orc.avisou_pagamento_em).getTime() : 0;
  if (Date.now() - ultimo < 10 * 60_000) return;
  if (!(await permitir(`pago:${r.orc.id}`, 5, 86400))) return;
  await q('update orcamentos set avisou_pagamento_em=now() where id=$1', [r.orc.id]);
  await registrar(r.orc.id, 'avisou_pagamento');
  await avisarDono(r.dono.id, r.orc, 'avisou_pagamento');
  revalidatePath(`/o/${token}`);
}

'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { exigirUsuario, fecharSessao } from '@/lib/auth';
import { q } from '@/lib/db';
import { buscarOrcamento, novoId, novoToken, registrar } from '@/lib/dados';
import { corValida } from '@/lib/format';
import { conferirChave } from '@/lib/pix';
import { contarUso } from '@/lib/servicos';
import { limparItens, type Status } from '@/lib/orc';

export type DadosOrcamento = {
  cliente: string;
  tel: string;
  itens: { d: string; q: number; v: number }[];
  desconto: number;
  sinal: number;
  validade: number;
  agenda: string;
  endereco: string;
  obs: string;
};

const txt = (v: unknown, n: number) => String(v ?? '').slice(0, n);
const SINAIS = [0, 20, 30, 40, 50, 100];

export async function salvarOrcamento(id: string | null, d: DadosOrcamento): Promise<{ id: string }> {
  const u = await exigirUsuario();
  const campos = [
    txt(d.cliente, 120),
    txt(d.tel, 30),
    JSON.stringify(limparItens(d.itens)),
    Math.max(0, Math.round((Number(d.desconto) || 0) * 100) / 100),
    SINAIS.includes(Number(d.sinal)) ? Number(d.sinal) : 0,
    Math.max(0, Math.min(365, Math.round(Number(d.validade) || 0))),
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d.agenda || '') ? d.agenda : '',
    txt(d.endereco, 200),
    txt(d.obs, 2000),
  ];
  if (id) {
    const r = await q(
      `update orcamentos o set cliente=$3, tel=$4, itens=$5::jsonb, desconto=$6, sinal=$7, validade=$8, agenda=$9, endereco=$10, obs=$11, atualizado_em=now(),
         confirmado_em = case when o.agenda = $9 then o.confirmado_em else null end,
         status = case when o.status in ('aprovado','ajuste') then 'aberto' else o.status end,
         aprovado_em = case when o.status = 'aprovado' then null else o.aprovado_em end
       where id=$1 and usuario_id=$2
       returning (select status from orcamentos where id=$1) as antes`,
      [id, u.id, ...campos],
    );
    if (!r.length) throw new Error('Orçamento não encontrado.');
    const antes = String((r[0] as { antes?: string }).antes || '');
    await registrar(id, antes === 'aprovado' ? 'editado_reaprovar' : 'editado');
    revalidatePath('/painel');
    return { id };
  }
  const novo = novoId();
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      await q(
        `insert into orcamentos (id, usuario_id, numero, token, cliente, tel, itens, desconto, sinal, validade, agenda, endereco, obs)
         values ($1, $2, (select coalesce(max(numero), 0) + 1 from orcamentos where usuario_id = $2), $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12)`,
        [novo, u.id, novoToken(), ...campos],
      );
      await registrar(novo, 'criado');
      await contarUso(u.id, d.itens.map((i) => String(i?.d ?? '')));
      revalidatePath('/painel');
      return { id: novo };
    } catch (e) {
      if (tentativa === 2) throw e;
    }
  }
  throw new Error('Não consegui salvar.');
}

// `avisou`: só para desfazer. Devolve o aviso de pagamento do cliente que a marcação tinha apagado.
// (Quando a função é a ação de um formulário, o último argumento é o FormData: por isso o teste de tipo.)
const quando = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

export async function mudarStatus(id: string, status: Status, avisou?: unknown) {
  const u = await exigirUsuario();
  if (!['aberto', 'ajuste', 'aprovado', 'pago', 'recusado'].includes(status)) return;
  await q(
    `update orcamentos set status=$3,
       pago_em = case when $3 = 'pago' then coalesce(pago_em, now()) else null end,
       avisou_pagamento_em = case when $3 = 'pago' then null else coalesce($4::timestamptz, avisou_pagamento_em) end,
       aprovado_em = case when $3 in ('aprovado','pago') then coalesce(aprovado_em, now()) else aprovado_em end,
       atualizado_em = now()
     where id=$1 and usuario_id=$2`,
    [id, u.id, status, quando(avisou)],
  );
  await registrar(id, 'status', status);
  revalidatePath('/painel');
  revalidatePath(`/painel/orcamento/${id}`);
}

export async function marcarSinal(id: string, recebido: boolean, avisou?: unknown) {
  const u = await exigirUsuario();
  await q(
    `update orcamentos set sinal_pago_em = ${recebido ? 'now()' : 'null'}, avisou_pagamento_em = case when $3 then null else coalesce($4::timestamptz, avisou_pagamento_em) end,
       status = case when $3 and status in ('aberto','ajuste') then 'aprovado' else status end,
       aprovado_em = case when $3 then coalesce(aprovado_em, now()) else aprovado_em end,
       atualizado_em = now()
     where id=$1 and usuario_id=$2`,
    [id, u.id, recebido, quando(avisou)],
  );
  await registrar(id, recebido ? 'sinal_recebido' : 'sinal_desfeito');
  revalidatePath('/painel');
  revalidatePath(`/painel/orcamento/${id}`);
}

export async function excluirOrcamento(id: string) {
  const u = await exigirUsuario();
  await q('delete from orcamentos where id=$1 and usuario_id=$2', [id, u.id]);
  revalidatePath('/painel');
  redirect('/painel');
}

export async function novoLink(id: string) {
  const u = await exigirUsuario();
  const o = await buscarOrcamento(u.id, id);
  if (!o) return;
  await q('update orcamentos set token=$3 where id=$1 and usuario_id=$2', [id, u.id, novoToken()]);
  await registrar(id, 'novo_link');
  revalidatePath(`/painel/orcamento/${id}`);
}

export type EstadoPerfil = { erro?: string; valores?: Record<string, string> };

export async function salvarPerfil(_: EstadoPerfil, f: FormData): Promise<EstadoPerfil> {
  const u = await exigirUsuario();
  const g = (k: string, n = 120) => String(f.get(k) ?? '').trim().slice(0, n);
  const tipo = ['cel', 'doc', 'email', 'evp'].includes(g('pix_tipo')) ? g('pix_tipo') : 'cel';
  const chave = conferirChave(tipo, g('pix_chave', 100));
  if (!chave.ok) {
    const valores = Object.fromEntries(['nome', 'prof', 'whats', 'cidade', 'pix_tipo', 'pix_chave', 'pix_nome', 'validade', 'cor'].map((k) => [k, g(k)]));
    return { erro: chave.erro, valores };
  }
  await q(
    `update usuarios set nome=$2, prof=$3, whats=$4, cidade=$5, pix_tipo=$6, pix_chave=$7, pix_nome=$8, cor=$9, validade=$10 where id=$1`,
    [u.id, g('nome', 80), g('prof', 60), g('whats', 30), g('cidade', 60), tipo, chave.chave, g('pix_nome', 60), corValida(g('cor', 7)), Math.max(1, Math.min(365, parseInt(g('validade')) || 15))],
  );
  revalidatePath('/painel', 'layout');
  redirect('/painel/perfil?ok=1');
}

export async function sair() {
  // Quem sai deste aparelho para de receber avisos nele.
  const jar = await cookies();
  const endpoint = jar.get('fechou_push')?.value;
  if (endpoint) {
    await q('delete from push_inscricoes where endpoint = $1', [endpoint]);
    jar.delete('fechou_push');
  }
  await fecharSessao();
  redirect('/entrar?entrar=1');
}


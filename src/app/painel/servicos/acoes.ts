'use server';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { novoId } from '@/lib/dados';
import { exemplosPara } from '@/lib/exemplos';

const MAX = 200;
export type Resposta = { erro?: string; ok?: boolean; n?: number };

const nomeLimpo = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
const precoLimpo = (v: unknown) => Math.max(0, Math.min(10_000_000, Math.round((Number(v) || 0) * 100) / 100));

function atualizar() {
  revalidatePath('/painel/servicos');
  revalidatePath('/painel/orcamento/[id]', 'page');
}

async function total(usuarioId: string) {
  return (await one<{ n: number }>('select count(*)::int as n from servicos where usuario_id = $1', [usuarioId]))?.n ?? 0;
}

export async function salvarServico(id: string | null, nome: string, preco: number): Promise<Resposta> {
  const u = await exigirUsuario();
  const n = nomeLimpo(nome);
  if (!n) return { erro: 'Escreva o nome do serviço.' };
  try {
    if (id) {
      const r = await q('update servicos set nome = $3, preco = $4 where id = $1 and usuario_id = $2 returning id', [id, u.id, n, precoLimpo(preco)]);
      if (!r.length) return { erro: 'Esse serviço não existe mais. Recarregue a página.' };
    } else {
      if ((await total(u.id)) >= MAX) return { erro: `O limite é de ${MAX} serviços. Apague alguns que você não usa.` };
      await q('insert into servicos (id, usuario_id, nome, preco) values ($1, $2, $3, $4)', [novoId(), u.id, n, precoLimpo(preco)]);
    }
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { erro: `Você já tem um serviço chamado "${n}".` };
    throw e;
  }
  atualizar();
  return { ok: true };
}

export async function apagarServico(id: string) {
  const u = await exigirUsuario();
  await q('delete from servicos where id = $1 and usuario_id = $2', [String(id), u.id]);
  atualizar();
}

// Guarda vários de uma vez (lista de exemplo ou itens do orçamento). Os que já existem ficam como estão.
async function guardar(usuarioId: string, lista: { nome: string; preco: number }[]) {
  const vagas = MAX - (await total(usuarioId));
  let n = 0;
  for (const s of lista) {
    if (n >= vagas) break;
    const nome = nomeLimpo(s.nome);
    if (!nome) continue;
    const r = await q(
      `insert into servicos (id, usuario_id, nome, preco) values ($1, $2, $3, $4)
       on conflict (usuario_id, lower(nome)) do nothing returning id`,
      [novoId(), usuarioId, nome, precoLimpo(s.preco)],
    );
    n += r.length;
  }
  atualizar();
  return n;
}

export async function usarExemplos(): Promise<Resposta> {
  const u = await exigirUsuario();
  const n = await guardar(u.id, exemplosPara(u.prof).map(([nome, preco]) => ({ nome, preco })));
  return { ok: true, n };
}

export async function guardarItens(itens: { d: string; v: number }[]): Promise<Resposta> {
  const u = await exigirUsuario();
  const lista = (Array.isArray(itens) ? itens : []).slice(0, 60).map((i) => ({ nome: String(i?.d ?? ''), preco: Number(i?.v) || 0 }));
  const n = await guardar(u.id, lista);
  return { ok: true, n };
}

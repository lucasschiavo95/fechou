'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exigirUsuario } from '@/lib/auth';
import { q } from '@/lib/db';
import { conferirChave } from '@/lib/pix';
import { usarExemplos } from '../servicos/acoes';

export type Estado = { erro?: string; valores?: Record<string, string> };

const ler = (f: FormData) => (k: string, n = 120) => String(f.get(k) ?? '').trim().slice(0, n);

// Passo 1: o negócio. Só mexe nestes campos.
export async function salvarNegocio(_: Estado, f: FormData): Promise<Estado> {
  const u = await exigirUsuario();
  const g = ler(f);
  if (!g('nome')) return { erro: 'Conte seu nome ou o nome da sua empresa.', valores: { nome: '', prof: g('prof'), whats: g('whats'), cidade: g('cidade') } };
  await q('update usuarios set nome=$2, prof=$3, whats=$4, cidade=$5 where id=$1', [u.id, g('nome', 80), g('prof', 60), g('whats', 30), g('cidade', 60)]);
  revalidatePath('/painel', 'layout');
  redirect('/painel/comecar?passo=2');
}

// Passo 2: o Pix. A chave é conferida aqui também, não só na tela.
export async function salvarPix(_: Estado, f: FormData): Promise<Estado> {
  const u = await exigirUsuario();
  const g = ler(f);
  const tipo = ['cel', 'doc', 'email', 'evp'].includes(g('pix_tipo')) ? g('pix_tipo') : 'cel';
  const valores = { pix_tipo: tipo, pix_chave: g('pix_chave', 100), pix_nome: g('pix_nome', 60) };
  if (!valores.pix_chave) return { erro: 'Digite sua chave Pix, ou toque em "Fazer depois".', valores };
  const chave = conferirChave(tipo, valores.pix_chave);
  if (!chave.ok) return { erro: chave.erro, valores };
  await q('update usuarios set pix_tipo=$2, pix_chave=$3, pix_nome=$4 where id=$1', [u.id, tipo, chave.chave, valores.pix_nome]);
  revalidatePath('/painel', 'layout');
  redirect('/painel/comecar?passo=3');
}

// Passo 3: se a pessoa quiser, já põe a lista de serviços de exemplo e abre o primeiro orçamento.
export async function terminar(f: FormData) {
  await exigirUsuario();
  if (f.get('exemplos') === 'sim') await usarExemplos();
  redirect('/painel/orcamento/novo');
}

'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { abrirSessao } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { novoId } from '@/lib/dados';

export type Estado = { erro?: string };

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const email = String(f.get('email') || '').trim().toLowerCase();
  const senha = String(f.get('senha') || '');
  const u = await one<{ id: string; senha_hash: string }>('select id, senha_hash from usuarios where email = $1', [email]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) return { erro: 'E-mail ou senha incorretos.' };
  await abrirSessao(u.id);
  redirect('/painel');
}

export async function criarConta(_: Estado, f: FormData): Promise<Estado> {
  const nome = String(f.get('nome') || '').trim().slice(0, 80);
  const email = String(f.get('email') || '').trim().toLowerCase();
  const senha = String(f.get('senha') || '');
  if (!nome) return { erro: 'Conte seu nome ou o nome da sua empresa.' };
  if (!emailOk(email)) return { erro: 'Esse e-mail não parece válido.' };
  if (senha.length < 8) return { erro: 'A senha precisa ter pelo menos 8 caracteres.' };
  if (await one('select 1 from usuarios where email = $1', [email])) return { erro: 'Já existe uma conta com esse e-mail. Entre por ali ao lado.' };
  const id = novoId();
  await q('insert into usuarios (id, email, senha_hash, nome) values ($1, $2, $3, $4)', [id, email, await bcrypt.hash(senha, 10), nome]);
  await abrirSessao(id);
  redirect('/painel/perfil?novo=1');
}

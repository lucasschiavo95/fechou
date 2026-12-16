'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { abrirSessao } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { novoId } from '@/lib/dados';
import { anotar, contar, ipCliente, permitir } from '@/lib/limite';

export type Estado = { erro?: string };

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const email = String(f.get('email') || '').trim().toLowerCase();
  const senha = String(f.get('senha') || '');
  const muitas = { erro: 'Muitas tentativas erradas. Espere 15 minutos ou use "Esqueci minha senha".' };
  // Por aparelho: no máximo 30 tentativas em 15 minutos. Por e-mail: no máximo 5 senhas erradas em 15 minutos.
  if (!(await permitir(`login-ip:${await ipCliente()}`, 30, 900))) return muitas;
  if ((await contar(`login-erro:${email}`, 900)) >= 5) return muitas;
  const u = await one<{ id: string; senha_hash: string }>('select id, senha_hash from usuarios where email = $1', [email]);
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) {
    await anotar(`login-erro:${email}`);
    return { erro: 'E-mail ou senha incorretos.' };
  }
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
  if (!(await permitir(`conta-ip:${await ipCliente()}`, 10, 3600))) return { erro: 'Muitas contas criadas deste aparelho. Tente de novo daqui a uma hora.' };
  const existe = { erro: 'Já existe uma conta com esse e-mail. Entre por ali ao lado.' };
  if (await one('select 1 from usuarios where email = $1', [email])) return existe;
  const id = novoId();
  try {
    await q('insert into usuarios (id, email, senha_hash, nome) values ($1, $2, $3, $4)', [id, email, await bcrypt.hash(senha, 10), nome]);
  } catch (e) {
    // Duas criações ao mesmo tempo com o mesmo e-mail: o banco recusa a segunda.
    if ((e as { code?: string }).code === '23505') return existe;
    throw e;
  }
  await abrirSessao(id);
  redirect('/painel/perfil?novo=1');
}

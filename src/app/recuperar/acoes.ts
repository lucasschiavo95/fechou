'use server';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { abrirSessao } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { origem } from '@/lib/dados';
import { enviarEmail } from '@/lib/email';
import { ipCliente, permitir } from '@/lib/limite';

export type Estado = { erro?: string; ok?: boolean };

const hashDo = (token: string) => createHash('sha256').update(token).digest('hex');

// Endereço que vai no e-mail. Não vem do pedido, para ninguém conseguir trocar o site do link.
async function enderecoDoApp() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV !== 'production') return origem();
  return null;
}

export async function pedirRecuperacao(_: Estado, f: FormData): Promise<Estado> {
  const email = String(f.get('email') || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: 'Esse e-mail não parece válido.' };
  if (!(await permitir(`recuperar-ip:${await ipCliente()}`, 10, 3600))) return { erro: 'Muitos pedidos deste aparelho. Tente de novo daqui a uma hora.' };
  // A resposta é sempre a mesma, exista a conta ou não, para ninguém descobrir quem usa o Fechou.
  const enviado = { ok: true };
  if (!(await permitir(`recuperar:${email}`, 3, 3600))) return enviado;
  const u = await one<{ id: string; nome: string }>('select id, nome from usuarios where email = $1', [email]);
  if (!u) return enviado;
  const base = await enderecoDoApp();
  if (!base) {
    console.error('Defina APP_URL (o endereço do site, como https://fechou.com.br) para enviar o link de recuperação de senha.');
    return enviado;
  }
  const token = randomBytes(32).toString('base64url');
  await q('update senha_tokens set usado_em = now() where usuario_id = $1 and usado_em is null', [u.id]);
  await q(`insert into senha_tokens (hash, usuario_id, expira_em) values ($1, $2, now() + interval '1 hour')`, [hashDo(token), u.id]);
  const link = `${base}/recuperar/${token}`;
  const ola = u.nome ? `Olá, ${u.nome.split(' ')[0]}!` : 'Olá!';
  await enviarEmail({
    para: email,
    assunto: 'Criar uma senha nova no Fechou',
    texto: `${ola}\n\nPara criar uma senha nova, abra o link abaixo. Ele vale por 1 hora e só funciona uma vez.\n\n${link}\n\nSe não foi você que pediu, ignore este e-mail: sua senha continua a mesma.`,
    html: `<p>${ola.replace(/[<>&"]/g, '')}</p><p>Para criar uma senha nova, toque no botão abaixo. O link vale por 1 hora e só funciona uma vez.</p><p><a href="${link}" style="display:inline-block;background:#111;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">Criar senha nova</a></p><p style="color:#555">Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.</p>`,
  });
  return enviado;
}

export async function tokenValido(token: string) {
  return !!(await one('select 1 from senha_tokens where hash = $1 and usado_em is null and expira_em > now()', [hashDo(token)]));
}

export async function redefinirSenha(token: string, _: Estado, f: FormData): Promise<Estado> {
  const senha = String(f.get('senha') || '');
  if (senha.length < 8) return { erro: 'A senha precisa ter pelo menos 8 caracteres.' };
  if (senha !== String(f.get('confirma') || '')) return { erro: 'As duas senhas não são iguais.' };
  const r = await one<{ usuario_id: string }>(
    'update senha_tokens set usado_em = now() where hash = $1 and usado_em is null and expira_em > now() returning usuario_id',
    [hashDo(token)],
  );
  if (!r) return { erro: 'Este link já foi usado ou venceu. Peça um novo.' };
  // Trocar a senha derruba as sessões abertas em outros aparelhos.
  const u = await one<{ email: string }>(
    'update usuarios set senha_hash = $2, sessao_versao = sessao_versao + 1 where id = $1 returning email',
    [r.usuario_id, await bcrypt.hash(senha, 10)],
  );
  await q('update senha_tokens set usado_em = now() where usuario_id = $1 and usado_em is null', [r.usuario_id]);
  if (u) await q('delete from tentativas where chave = $1', [`login-erro:${u.email}`]);
  await abrirSessao(r.usuario_id);
  redirect('/painel?senha=1');
}

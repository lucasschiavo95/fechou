import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { one } from './db';
import type { Perfil } from './orc';

const COOKIE = 'fechou_sessao';
const DIAS = 30;

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === 'production') throw new Error('Defina SESSION_SECRET nas variáveis de ambiente.');
    return new TextEncoder().encode('segredo-de-desenvolvimento-nao-use-em-producao');
  }
  return new TextEncoder().encode(s);
}

export async function abrirSessao(usuarioId: string) {
  const jwt = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(usuarioId)
    .setIssuedAt()
    .setExpirationTime(`${DIAS}d`)
    .sign(segredo());
  (await cookies()).set(COOKIE, jwt, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DIAS * 86400,
  });
}

export async function fecharSessao() {
  (await cookies()).delete(COOKIE);
}

export async function usuarioAtual(): Promise<Perfil | null> {
  const jwt = (await cookies()).get(COOKIE)?.value;
  if (!jwt) return null;
  try {
    const { payload } = await jwtVerify(jwt, segredo());
    if (!payload.sub) return null;
    return await one<Perfil>(
      'select id, email, nome, prof, whats, cidade, pix_tipo, pix_chave, pix_nome, cor, validade from usuarios where id = $1',
      [payload.sub],
    );
  } catch {
    return null;
  }
}

export async function exigirUsuario() {
  const u = await usuarioAtual();
  if (!u) redirect('/entrar');
  return u;
}

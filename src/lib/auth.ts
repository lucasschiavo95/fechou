import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { segredoDaSessao } from './config';
import { one } from './db';
import type { Perfil } from './orc';

const COOKIE = 'fechou_sessao';
const DIAS = 30;

// SESSION_SECRET, se existir; senão, um segredo criado pelo app e guardado no banco.
async function segredo() {
  return new TextEncoder().encode(await segredoDaSessao());
}

// A sessão leva a "versão" do usuário. Trocar a senha aumenta a versão e derruba as sessões antigas.
export async function abrirSessao(usuarioId: string) {
  const u = await one<{ v: number }>('select sessao_versao as v from usuarios where id = $1', [usuarioId]);
  const jwt = await new SignJWT({ v: u?.v ?? 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(usuarioId)
    .setIssuedAt()
    .setExpirationTime(`${DIAS}d`)
    .sign(await segredo());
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
    const { payload } = await jwtVerify(jwt, await segredo());
    if (!payload.sub) return null;
    const r = await one<Perfil & { sessao_versao: number }>(
      'select id, email, nome, prof, whats, cidade, pix_tipo, pix_chave, pix_nome, cor, validade, sessao_versao from usuarios where id = $1',
      [payload.sub],
    );
    if (!r || r.sessao_versao !== (Number(payload.v) || 0)) return null;
    const { sessao_versao: _, ...perfil } = r;
    return perfil;
  } catch {
    return null;
  }
}

export async function exigirUsuario() {
  const u = await usuarioAtual();
  if (!u) redirect('/entrar?entrar=1');
  return u;
}

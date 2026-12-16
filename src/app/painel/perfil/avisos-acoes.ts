'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { entregar, mensagemAviso, type Entrega } from '@/lib/avisos';
import { q, one } from '@/lib/db';
import { enderecoDoApp } from '@/lib/endereco';
import { permitir } from '@/lib/limite';
import type { Orcamento } from '@/lib/orc';

// Só os serviços de notificação dos navegadores. Assim o servidor nunca é usado para chamar outro endereço qualquer.
const SERVICOS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];

function endpointOk(endpoint: string) {
  try {
    const u = new URL(endpoint);
    if (process.env.NODE_ENV !== 'production' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) return u.protocol === 'https:';
    return u.protocol === 'https:' && SERVICOS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch {
    return false;
  }
}

type Inscricao = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function ativarPush(sub: Inscricao, aparelho: string) {
  const u = await exigirUsuario();
  const endpoint = String(sub?.endpoint || '');
  const p256dh = String(sub?.keys?.p256dh || '');
  const auth = String(sub?.keys?.auth || '');
  if (endpoint.length > 1000 || !endpointOk(endpoint) || !/^[A-Za-z0-9_-]{80,100}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,30}$/.test(auth)) {
    return { erro: 'Este navegador mandou uma inscrição que não reconhecemos.' };
  }
  await q(
    `insert into push_inscricoes (endpoint, usuario_id, p256dh, auth, aparelho) values ($1, $2, $3, $4, $5)
     on conflict (endpoint) do update set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth, aparelho = excluded.aparelho, criado_em = now()`,
    [endpoint, u.id, p256dh, auth, String(aparelho || '').slice(0, 60)],
  );
  // No máximo 10 aparelhos por conta: os mais antigos saem.
  await q(
    `delete from push_inscricoes where usuario_id = $1 and endpoint not in (select endpoint from push_inscricoes where usuario_id = $1 order by criado_em desc limit 10)`,
    [u.id],
  );
  // Guardado para o "Sair" deste aparelho também parar os avisos aqui.
  (await cookies()).set('fechou_push', endpoint, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 400 * 86400 });
  revalidatePath('/painel/perfil');
  return { ok: true };
}

export async function desativarPush(endpoint: string) {
  const u = await exigirUsuario();
  await q('delete from push_inscricoes where endpoint = $1 and usuario_id = $2', [String(endpoint || ''), u.id]);
  (await cookies()).delete('fechou_push');
  revalidatePath('/painel/perfil');
}

export async function pushAtivoAqui(endpoint: string) {
  const u = await exigirUsuario();
  return !!(await one('select 1 from push_inscricoes where endpoint = $1 and usuario_id = $2', [String(endpoint || ''), u.id]));
}

export async function mudarAvisoEmail(ligado: boolean) {
  const u = await exigirUsuario();
  await q('update usuarios set aviso_email = $2 where id = $1', [u.id, !!ligado]);
  revalidatePath('/painel/perfil');
}

export async function testarAvisos(): Promise<Entrega & { erro?: string }> {
  const u = await exigirUsuario();
  if (!(await permitir(`teste-aviso:${u.id}`, 5, 600))) return { email: false, aparelhos: 0, erro: 'Muitos testes seguidos. Espere alguns minutos.' };
  const falso = { id: '', numero: 0, cliente: '', itens: [], desconto: 0, sinal: 0 } as unknown as Orcamento;
  const a = { ...mensagemAviso('teste', falso), caminho: '/painel/perfil', tag: 'teste' };
  return entregar(u.id, a, await enderecoDoApp());
}

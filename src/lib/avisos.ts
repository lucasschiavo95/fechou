import 'server-only';
import { after } from 'next/server';
import { sendNotification, type WebPushError } from 'web-push';
import { one, q } from './db';
import { enviarEmail } from './email';
import { enderecoDoApp } from './endereco';
import { dinheiro } from './format';
import { devido, numero, totais, valorSinal, type Orcamento } from './orc';

// Avisos para o profissional quando o cliente mexe no orçamento: por e-mail e por notificação no celular.

export type TipoAviso = 'visto' | 'aprovado' | 'ajuste' | 'avisou_pagamento' | 'teste';
export type Aviso = { titulo: string; corpo: string; caminho: string; tag: string };

export function mensagemAviso(tipo: TipoAviso, o: Orcamento, texto = ''): Aviso {
  const quem = o.cliente || 'Seu cliente';
  const n = `nº ${numero(o.numero)}`;
  const total = totais(o).total;
  const caminho = `/painel/orcamento/${o.id}`;
  const m = (titulo: string, corpo: string) => ({ titulo, corpo, caminho, tag: `${o.id}-${tipo}` });
  switch (tipo) {
    case 'visto':
      return m(`${quem} abriu o orçamento ${n}`, `Total ${dinheiro(total)}. Bom momento para mandar uma mensagem.`);
    case 'aprovado':
      return m(`${quem} aprovou o orçamento ${n}`, o.sinal > 0 ? `Total ${dinheiro(total)}. Falta o sinal de ${dinheiro(valorSinal(o))}.` : `Total ${dinheiro(total)}.`);
    case 'ajuste':
      return m(`${quem} pediu um ajuste no orçamento ${n}`, `“${texto.trim().slice(0, 180)}”`);
    case 'avisou_pagamento':
      return m(`${quem} avisou que pagou ${dinheiro(devido(o))}`, `Orçamento ${n}. Confira no app do banco antes de marcar como pago.`);
    default:
      return m('Aviso de teste do Fechou', 'Se você está lendo isto, os avisos estão funcionando.');
  }
}

export function chavesVapid() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return publicKey && privateKey ? { publicKey, privateKey } : null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type Entrega = { email: boolean; aparelhos: number };

// Entrega o aviso agora e diz por onde ele saiu.
export async function entregar(usuarioId: string, a: Aviso, base: string | null): Promise<Entrega> {
  const u = await one<{ email: string; aviso_email: boolean }>('select email, aviso_email from usuarios where id = $1', [usuarioId]);
  if (!u) return { email: false, aparelhos: 0 };
  const [email, aparelhos] = await Promise.all([
    u.aviso_email && base
      ? enviarEmail({
          para: u.email,
          assunto: a.titulo,
          texto: `${a.titulo}\n\n${a.corpo}\n\nAbrir: ${base}${a.caminho}`,
          html: `<p style="font-size:18px;font-weight:700;margin:0 0 6px">${esc(a.titulo)}</p><p style="margin:0 0 16px">${esc(a.corpo)}</p><p><a href="${base}${a.caminho}" style="display:inline-block;background:#111;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">Abrir no Fechou</a></p><p style="color:#777;font-size:13px">Para não receber estes e-mails, desligue em Meus dados, no Fechou.</p>`,
        })
      : Promise.resolve(false),
    enviarPush(usuarioId, a, base),
  ]);
  return { email, aparelhos };
}

async function enviarPush(usuarioId: string, a: Aviso, base: string | null) {
  const chaves = chavesVapid();
  if (!chaves) return 0;
  const subject = process.env.VAPID_SUBJECT || (base?.startsWith('https://') ? base : 'mailto:avisos@example.com');
  const lista = await q<{ endpoint: string; p256dh: string; auth: string }>('select endpoint, p256dh, auth from push_inscricoes where usuario_id = $1', [usuarioId]);
  const payload = JSON.stringify({ titulo: a.titulo, corpo: a.corpo, url: a.caminho, tag: a.tag });
  const r = await Promise.all(
    lista.map(async (s) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject, ...chaves },
          TTL: 86400,
          urgency: 'high',
          timeout: 8000,
        });
        return 1;
      } catch (e) {
        const codigo = (e as WebPushError).statusCode;
        // 404 e 410: o aparelho cancelou a inscrição (desinstalou, limpou o navegador). Não adianta tentar de novo.
        if (codigo === 404 || codigo === 410) await q('delete from push_inscricoes where endpoint = $1', [s.endpoint]);
        else console.error('Notificação recusada:', codigo ?? (e as Error).message);
        return 0;
      }
    }),
  );
  return r.reduce<number>((x, y) => x + y, 0);
}

// Para as ações do cliente: o aviso sai depois que a página do cliente já respondeu, sem deixá-la lenta.
export async function avisarDono(usuarioId: string, o: Orcamento, tipo: TipoAviso, texto = '') {
  const base = await enderecoDoApp(); // lido antes: depois da resposta não dá mais para ler o pedido
  const a = mensagemAviso(tipo, o, texto);
  after(() => entregar(usuarioId, a, base).then(() => undefined, (e) => console.error('Falha ao avisar o profissional:', e)));
}

import { arquivoIcs } from '@/lib/agenda';
import { buscarPorToken, origem } from '@/lib/dados';
import { enderecoDoApp } from '@/lib/endereco';
import { numero } from '@/lib/orc';

export const dynamic = 'force-dynamic';

// Evento do serviço para o cliente pôr na agenda dele. Só depois de aprovado.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await buscarPorToken(token);
  if (!r) return new Response('Orçamento não encontrado.', { status: 404 });
  const { orc, dono } = r;
  if (orc.status !== 'aprovado' && orc.status !== 'pago') return new Response('O serviço ainda não foi aprovado.', { status: 404 });
  const base = (await enderecoDoApp()) ?? (await origem());
  const ics = arquivoIcs(orc, { para: 'cliente', nomeDoProfissional: dono.nome, telefoneDoProfissional: dono.whats, link: `${base}/o/${token}`, agora: new Date() });
  if (!ics) return new Response('Este serviço ainda não tem data marcada.', { status: 404 });
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="servico-${numero(orc.numero)}.ics"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

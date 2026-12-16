import { usuarioAtual } from '@/lib/auth';
import { arquivoIcs } from '@/lib/agenda';
import { buscarOrcamento, origem } from '@/lib/dados';
import { enderecoDoApp } from '@/lib/endereco';
import { numero } from '@/lib/orc';

export const dynamic = 'force-dynamic';

// Evento do serviço para o profissional pôr na agenda do celular.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioAtual();
  if (!u) return new Response('Entre na sua conta para baixar.', { status: 401 });
  const { id } = await params;
  const o = await buscarOrcamento(u.id, id);
  if (!o || o.status === 'recusado') return new Response('Orçamento não encontrado.', { status: 404 });
  const base = (await enderecoDoApp()) ?? (await origem());
  const ics = arquivoIcs(o, { para: 'profissional', nomeDoProfissional: u.nome, link: `${base}/painel/orcamento/${o.id}`, agora: new Date() });
  if (!ics) return new Response('Este orçamento ainda não tem data marcada.', { status: 404 });
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="servico-${numero(o.numero)}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

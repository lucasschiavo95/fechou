import { buscarPorToken, origem } from '@/lib/dados';
import { documentos, type Documento } from '@/lib/cobranca';
import { enderecoDoApp } from '@/lib/endereco';
import { gerarPdf, nomeArquivo } from '@/lib/pdf';

export const dynamic = 'force-dynamic';

// PDF do orçamento ou do recibo. Quem tem o link do cliente pode baixar, como na página.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await buscarPorToken(token);
  if (!r) return new Response('Orçamento não encontrado.', { status: 404 });
  const { orc, dono } = r;
  const pedido = new URL(req.url).searchParams.get('doc') as Documento | null;
  const disponiveis = documentos(orc);
  const doc = pedido && disponiveis.includes(pedido) ? pedido : pedido ? null : disponiveis[disponiveis.length - 1];
  if (!doc) return new Response('Este documento ainda não existe para este orçamento.', { status: 404 });
  const base = (await enderecoDoApp()) ?? (await origem());
  const pdf = await gerarPdf(orc, dono, doc, `${base}/o/${token}`);
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${nomeArquivo(orc, doc)}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

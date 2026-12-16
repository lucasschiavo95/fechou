import { revalidatePath } from 'next/cache';
import { usuarioAtual } from '@/lib/auth';
import { q } from '@/lib/db';
import { registrar } from '@/lib/dados';

export const dynamic = 'force-dynamic';

// O botão "Confirmar no WhatsApp" avisa aqui (por sendBeacon) que a confirmação foi aberta para envio.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Só aceita pedidos vindos do próprio app.
  const de = req.headers.get('origin');
  if (!de || new URL(de).host !== new URL(req.url).host) return new Response(null, { status: 403 });
  const u = await usuarioAtual();
  if (!u) return new Response(null, { status: 401 });
  const { id } = await params;
  const r = await q(`update orcamentos set confirmado_em = now() where id = $1 and usuario_id = $2 and agenda <> '' returning id`, [id, u.id]);
  if (!r.length) return new Response(null, { status: 404 });
  await registrar(id, 'confirmou');
  revalidatePath('/painel/agenda');
  return new Response(null, { status: 204 });
}

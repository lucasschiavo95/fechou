import { usuarioAtual } from '@/lib/auth';
import { orcamentosDoAno } from '@/lib/dados';
import { resumoDoAno } from '@/lib/faturamento';
import { numero } from '@/lib/orc';

export const dynamic = 'force-dynamic';

// Planilha dos pagamentos do ano, no formato que o Excel em português abre direto (";" e vírgula decimal).
const celula = (v: string) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita que o Excel trate o texto como fórmula
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const TIPO = { sinal: 'Sinal', restante: 'Restante', total: 'Pagamento' } as const;

export async function GET(req: Request) {
  const u = await usuarioAtual();
  if (!u) return new Response('Entre na sua conta para baixar.', { status: 401 });
  const ano = Number(new URL(req.url).searchParams.get('ano')) || new Date().getFullYear();
  if (ano < 2000 || ano > 2100) return new Response('Ano inválido.', { status: 400 });
  const r = resumoDoAno(await orcamentosDoAno(u.id, ano), ano);
  const linhas = [
    ['Data', 'Orçamento', 'Cliente', 'Tipo', 'Valor (R$)'],
    ...r.pagamentos.map((p) => [
      p.data.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      numero(p.numero),
      p.cliente,
      TIPO[p.tipo],
      p.valor.toFixed(2).replace('.', ','),
    ]),
    ['', '', '', 'Total', r.totalAno.toFixed(2).replace('.', ',')],
  ];
  const csv = '\uFEFF' + linhas.map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n';
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="faturamento-${ano}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

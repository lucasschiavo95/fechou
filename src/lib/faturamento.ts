import { totais, valorSinal, type Orcamento } from './orc';

// Faturamento = dinheiro que entrou: o sinal na data em que foi marcado como recebido,
// e o restante (ou o total, se não houve sinal) na data em que o orçamento foi marcado como pago.

export type Pagamento = { data: Date; valor: number; tipo: 'sinal' | 'restante' | 'total'; numero: number; cliente: string };

const r2 = (n: number) => Math.round(n * 100) / 100;

export function pagamentosDe(o: Orcamento): Pagamento[] {
  const { total } = totais(o);
  const base = { numero: o.numero, cliente: o.cliente };
  const l: Pagamento[] = [];
  const sinal = Number(o.sinal) > 0 && o.sinal_pago_em ? valorSinal(o) : 0;
  if (sinal > 0) l.push({ ...base, data: new Date(o.sinal_pago_em!), valor: sinal, tipo: 'sinal' });
  if (o.status === 'pago' && o.pago_em) {
    const resto = r2(total - sinal);
    if (resto > 0) l.push({ ...base, data: new Date(o.pago_em), valor: resto, tipo: sinal > 0 ? 'restante' : 'total' });
  }
  return l;
}

const TZ = 'America/Sao_Paulo';
const PARTES = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' });

// Ano e mês (1 a 12) no horário de Brasília.
export function anoMes(d: Date | string) {
  const p = PARTES.formatToParts(new Date(d));
  return { ano: Number(p.find((x) => x.type === 'year')!.value), mes: Number(p.find((x) => x.type === 'month')!.value) };
}

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export type Mes = { mes: number; recebido: number; pagamentos: number; criados: number; aprovados: number; futuro: boolean };

export function resumoDoAno(orcs: Orcamento[], ano: number, agora = new Date()) {
  const hoje = anoMes(agora);
  const meses: Mes[] = MESES.map((_, i) => ({
    mes: i + 1, recebido: 0, pagamentos: 0, criados: 0, aprovados: 0,
    futuro: ano > hoje.ano || (ano === hoje.ano && i + 1 > hoje.mes),
  }));
  const lista: Pagamento[] = [];
  const pagosNoAno = new Set<number>();
  let totalPagos = 0;
  for (const o of orcs) {
    for (const p of pagamentosDe(o)) {
      const m = anoMes(p.data);
      if (m.ano !== ano) continue;
      meses[m.mes - 1].recebido = r2(meses[m.mes - 1].recebido + p.valor);
      meses[m.mes - 1].pagamentos++;
      lista.push(p);
    }
    const c = anoMes(o.criado_em);
    if (c.ano === ano) meses[c.mes - 1].criados++;
    if (o.aprovado_em && (o.status === 'aprovado' || o.status === 'pago')) {
      const a = anoMes(o.aprovado_em);
      if (a.ano === ano) meses[a.mes - 1].aprovados++;
    }
    if (o.status === 'pago' && o.pago_em && anoMes(o.pago_em).ano === ano && !pagosNoAno.has(o.numero)) {
      pagosNoAno.add(o.numero);
      totalPagos += totais(o).total;
    }
  }
  const criados = orcs.filter((o) => anoMes(o.criado_em).ano === ano);
  const aprovadosDosCriados = criados.filter((o) => o.status === 'aprovado' || o.status === 'pago').length;
  lista.sort((a, b) => a.data.getTime() - b.data.getTime());
  return {
    meses,
    pagamentos: lista,
    totalAno: r2(meses.reduce((a, m) => a + m.recebido, 0)),
    taxaAprovacao: criados.length ? aprovadosDosCriados / criados.length : null,
    criadosNoAno: criados.length,
    ticketMedio: pagosNoAno.size ? r2(totalPagos / pagosNoAno.size) : null,
  };
}

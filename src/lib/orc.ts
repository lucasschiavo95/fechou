// Regras de um orçamento: totais, sinal, quanto falta pagar e textos prontos.

export type Item = { d: string; q: number; v: number };

export type Status = 'aberto' | 'ajuste' | 'aprovado' | 'pago' | 'recusado';

export const STATUS: Record<Status, string> = {
  aberto: 'Aguardando cliente',
  ajuste: 'Cliente pediu ajuste',
  aprovado: 'Aprovado',
  pago: 'Pago',
  recusado: 'Recusado',
};

export type Orcamento = {
  id: string;
  numero: number;
  token: string;
  cliente: string;
  tel: string;
  itens: Item[];
  desconto: number;
  sinal: number;
  validade: number;
  agenda: string;
  endereco: string;
  obs: string;
  status: Status;
  criado_em: Date;
  visto_em: Date | null;
  aprovado_em: Date | null;
  sinal_pago_em: Date | null;
  pago_em: Date | null;
  avisou_pagamento_em: Date | null;
  confirmado_em: Date | null;
};

export type Perfil = {
  id: string;
  email: string;
  nome: string;
  prof: string;
  whats: string;
  cidade: string;
  pix_tipo: string;
  pix_chave: string;
  pix_nome: string;
  cor: string;
  validade: number;
};

const r2 = (v: number) => Math.round((v || 0) * 100) / 100;

export function totais(o: Pick<Orcamento, 'itens' | 'desconto'>) {
  const sub = r2(o.itens.reduce((a, i) => a + (Number(i.q) || 0) * (Number(i.v) || 0), 0));
  return { sub, total: Math.max(0, r2(sub - (Number(o.desconto) || 0))) };
}

export const valorSinal = (o: Pick<Orcamento, 'itens' | 'desconto' | 'sinal'>) =>
  r2((totais(o).total * (Number(o.sinal) || 0)) / 100);

export type Etapa = 'pago' | 'sinal' | 'restante' | 'total';

export function etapa(o: Pick<Orcamento, 'status' | 'sinal' | 'sinal_pago_em'>): Etapa {
  if (o.status === 'pago') return 'pago';
  if (Number(o.sinal) > 0 && !o.sinal_pago_em) return 'sinal';
  if (Number(o.sinal) > 0) return 'restante';
  return 'total';
}

export function devido(o: Pick<Orcamento, 'itens' | 'desconto' | 'sinal' | 'status' | 'sinal_pago_em'>) {
  const { total } = totais(o);
  const e = etapa(o);
  if (e === 'pago') return 0;
  if (e === 'sinal') return valorSinal(o);
  if (e === 'restante') return r2(total - valorSinal(o));
  return total;
}

export const validoAte = (o: Pick<Orcamento, 'criado_em' | 'validade'>) =>
  new Date(new Date(o.criado_em).getTime() + (Number(o.validade) || 0) * 864e5);

export const vencido = (o: Pick<Orcamento, 'criado_em' | 'validade' | 'status'>, agora = new Date()) =>
  (o.status === 'aberto' || o.status === 'ajuste') && validoAte(o) < agora;

export const numero = (n: number) => String(n || 0).padStart(4, '0');

export function limparItens(itens: unknown): Item[] {
  if (!Array.isArray(itens)) return [];
  return itens
    .slice(0, 60)
    .map((i) => ({
      d: String((i as Item)?.d ?? '').slice(0, 200),
      q: Math.max(0, Math.min(100000, Number((i as Item)?.q) || 0)),
      v: Math.max(0, Math.min(10000000, r2(Number((i as Item)?.v) || 0))),
    }))
    .filter((i) => i.d.trim() || i.v);
}

export function linkWhats(tel: string, texto: string) {
  let t = String(tel || '').replace(/\D/g, '');
  if (t && t.length <= 11) t = '55' + t;
  return 'https://wa.me/' + t + '?text=' + encodeURIComponent(texto);
}

export const primeiroNome = (n: string) => String(n || '').trim().split(/\s+/)[0] || '';

import { hojeEmBrasilia, lerAgenda, somarDias } from './agenda';
import { etapa, vencido, type Orcamento } from './orc';

// Situação do orçamento, com as mesmas palavras e o mesmo ícone em todas as telas.
export type Icone = 'espera' | 'olho' | 'lapis' | 'check' | 'alerta' | 'pago' | 'x' | 'vencido';
export type Situacao = { t: string; tom: '' | 'bom' | 'alerta'; icone: Icone };

export function situacao(o: Orcamento, agora = new Date()): Situacao {
  if (o.status === 'pago') return { t: 'Pago', tom: 'bom', icone: 'pago' };
  if (o.avisou_pagamento_em) return { t: 'Avisou que pagou: confira', tom: 'alerta', icone: 'alerta' };
  if (o.status === 'ajuste') return { t: 'Pediu mudança', tom: 'alerta', icone: 'lapis' };
  if (o.status === 'aprovado') return { t: 'Aprovado', tom: 'bom', icone: 'check' };
  if (o.status === 'recusado') return { t: 'Recusado', tom: '', icone: 'x' };
  if (vencido(o, agora)) return { t: 'Validade vencida', tom: '', icone: 'vencido' };
  if (o.visto_em) return { t: 'Cliente abriu', tom: '', icone: 'olho' };
  return { t: 'Esperando o cliente', tom: '', icone: 'espera' };
}

// Filtros da lista: cada orçamento cai em um grupo (ou em nenhum, se recusado ou vencido).
export type Filtro = 'todos' | 'esperando' | 'aprovados' | 'pagos';
export function grupo(o: Orcamento, agora = new Date()): Filtro | null {
  if (o.status === 'pago') return 'pagos';
  if (o.status === 'aprovado') return 'aprovados';
  if (o.status === 'recusado' || vencido(o, agora)) return null;
  return 'esperando';
}

// O que o profissional precisa fazer agora, do mais urgente para o menos.
export type Pendencia =
  | { tipo: 'conferir'; o: Orcamento }
  | { tipo: 'mudanca'; o: Orcamento }
  | { tipo: 'confirmar'; o: Orcamento; quando: 'Hoje' | 'Amanhã' }
  | { tipo: 'cobrar_servico'; o: Orcamento }
  | { tipo: 'cobrar_sinal'; o: Orcamento }
  | { tipo: 'nao_abriu'; o: Orcamento; dias: number }
  | { tipo: 'sem_resposta'; o: Orcamento; dias: number };

const DIA = 864e5;
const diasDesde = (d: Date | null, agora: Date) => (d ? Math.floor((agora.getTime() - new Date(d).getTime()) / DIA) : 0);

export function pendencias(lista: Orcamento[], agora = new Date()): Pendencia[] {
  const hoje = hojeEmBrasilia(agora);
  const amanha = somarDias(hoje, 1);
  const r: Pendencia[][] = [[], [], [], [], [], [], []];
  for (const o of lista) {
    if (o.status === 'pago' || o.status === 'recusado') continue;
    const h = lerAgenda(o.agenda);
    if (o.avisou_pagamento_em) { r[0].push({ tipo: 'conferir', o }); continue; }
    if (o.status === 'ajuste') { r[1].push({ tipo: 'mudanca', o }); continue; }
    if (o.status === 'aprovado') {
      if (h && (h.dia === hoje || h.dia === amanha) && !o.confirmado_em && o.tel) { r[2].push({ tipo: 'confirmar', o, quando: h.dia === hoje ? 'Hoje' : 'Amanhã' }); continue; }
      if (h && h.dia < hoje) { r[3].push({ tipo: 'cobrar_servico', o }); continue; }
      if (etapa(o) === 'sinal' && diasDesde(o.aprovado_em, agora) >= 1) r[4].push({ tipo: 'cobrar_sinal', o });
      continue;
    }
    if (vencido(o, agora)) continue;
    const dias = diasDesde(o.criado_em, agora);
    if (!o.visto_em && dias >= 1) r[5].push({ tipo: 'nao_abriu', o, dias });
    else if (o.visto_em && diasDesde(o.visto_em, agora) >= 2) r[6].push({ tipo: 'sem_resposta', o, dias: diasDesde(o.visto_em, agora) });
  }
  // Serviços para confirmar: o mais cedo primeiro.
  r[2].sort((a, b) => a.o.agenda.localeCompare(b.o.agenda));
  return r.flat();
}

// "Bom dia", "Boa tarde" ou "Boa noite" no horário de Brasília.
export function saudacao(agora = new Date()) {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(agora));
  return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
}

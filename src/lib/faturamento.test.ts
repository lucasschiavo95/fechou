import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anoMes, pagamentosDe, resumoDoAno } from './faturamento';
import type { Orcamento } from './orc';

const base = {
  id: 'x', token: 't', tel: '', validade: 15, agenda: '', endereco: '', obs: '', visto_em: null, avisou_pagamento_em: null,
  itens: [{ d: 'Tomadas', q: 6, v: 35 }, { d: 'Chuveiro', q: 1, v: 120 }, { d: 'Disjuntor', q: 1, v: 48.9 }], desconto: 20,
} as unknown as Orcamento;
const orc = (o: Record<string, unknown>) => ({ ...base, numero: 1, cliente: 'Ana', sinal: 0, status: 'aberto', criado_em: '2026-11-10T12:00:00Z', aprovado_em: null, sinal_pago_em: null, pago_em: null, ...o }) as unknown as Orcamento;

test('o mês segue o horário de Brasília', () => {
  assert.deepEqual(anoMes('2026-12-01T02:00:00Z'), { ano: 2026, mes: 11 }); // 23h de 30/11 em Brasília
  assert.deepEqual(anoMes('2026-12-01T03:00:00Z'), { ano: 2026, mes: 12 });
  assert.deepEqual(anoMes('2027-01-01T02:59:00Z'), { ano: 2026, mes: 12 });
});

test('sinal e restante entram cada um na sua data', () => {
  const o = orc({ sinal: 30, status: 'pago', aprovado_em: '2026-11-11T12:00:00Z', sinal_pago_em: '2026-11-12T12:00:00Z', pago_em: '2026-12-05T12:00:00Z' });
  const p = pagamentosDe(o);
  assert.deepEqual(p.map((x) => [x.tipo, x.valor]), [['sinal', 107.67], ['restante', 251.23]]);
});

test('sem sinal, entra o total no pagamento; sinal recebido sem pagamento final só conta o sinal', () => {
  assert.deepEqual(pagamentosDe(orc({ status: 'pago', pago_em: '2026-12-05T12:00:00Z' })).map((x) => [x.tipo, x.valor]), [['total', 358.9]]);
  assert.deepEqual(pagamentosDe(orc({ sinal: 50, status: 'aprovado', sinal_pago_em: '2026-12-05T12:00:00Z' })).map((x) => [x.tipo, x.valor]), [['sinal', 179.45]]);
  assert.deepEqual(pagamentosDe(orc({ sinal: 100, status: 'pago', sinal_pago_em: '2026-12-01T12:00:00Z', pago_em: '2026-12-05T12:00:00Z' })).map((x) => [x.tipo, x.valor]), [['sinal', 358.9]]);
  assert.deepEqual(pagamentosDe(orc({ sinal: 30, status: 'aprovado' })), []);
});

test('resumo do ano soma por mês e calcula taxa e ticket', () => {
  const lista = [
    orc({ numero: 1, sinal: 30, status: 'pago', aprovado_em: '2026-11-11T12:00:00Z', sinal_pago_em: '2026-11-12T12:00:00Z', pago_em: '2026-12-05T12:00:00Z' }),
    orc({ numero: 2, status: 'pago', aprovado_em: '2026-12-01T12:00:00Z', pago_em: '2026-12-02T12:00:00Z', criado_em: '2026-12-01T12:00:00Z' }),
    orc({ numero: 3, status: 'aberto', criado_em: '2026-12-03T12:00:00Z' }),
    orc({ numero: 4, status: 'recusado', criado_em: '2026-12-04T12:00:00Z' }),
    orc({ numero: 5, status: 'pago', pago_em: '2025-12-20T12:00:00Z', criado_em: '2025-12-01T12:00:00Z' }),
  ];
  const r = resumoDoAno(lista, 2026, new Date('2026-12-16T12:00:00Z'));
  assert.equal(r.meses[10].recebido, 107.67);
  assert.equal(r.meses[11].recebido, 610.13); // 251,23 + 358,90
  assert.equal(r.meses[11].pagamentos, 2);
  assert.equal(r.totalAno, 717.8);
  assert.equal(r.meses[10].criados, 1);
  assert.equal(r.meses[11].criados, 3);
  assert.equal(r.taxaAprovacao, 0.5); // 2 de 4 criados em 2026
  assert.equal(r.ticketMedio, 358.9);
  assert.equal(r.meses[11].futuro, false);
  assert.equal(resumoDoAno(lista, 2026, new Date('2026-06-01T12:00:00Z')).meses[11].futuro, true);
  assert.equal(resumoDoAno(lista, 2025).totalAno, 358.9);
});

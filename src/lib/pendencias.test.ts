import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grupo, pendencias, saudacao, situacao } from './pendencias';
import type { Orcamento } from './orc';

let n = 0;
const orc = (o: Record<string, unknown>) =>
  ({
    id: 'id-' + ++n, numero: n, token: 't', cliente: 'Ana Souza', tel: '(11) 5550-1234', validade: 15, agenda: '', endereco: '', obs: '',
    itens: [{ d: 'Chuveiro', q: 1, v: 120 }], desconto: 0, sinal: 0, status: 'aberto',
    criado_em: new Date('2026-12-15T12:00:00Z'), visto_em: null, aprovado_em: null, sinal_pago_em: null, pago_em: null, avisou_pagamento_em: null, confirmado_em: null,
    ...o,
  }) as unknown as Orcamento;

// 16/12/2026, 10:00 em Brasília.
const agora = new Date('2026-12-16T13:00:00Z');

test('situação usa as mesmas palavras em todo lugar', () => {
  assert.equal(situacao(orc({}), agora).t, 'Esperando o cliente');
  assert.equal(situacao(orc({ visto_em: agora }), agora).t, 'Cliente abriu');
  assert.equal(situacao(orc({ status: 'ajuste' }), agora).t, 'Pediu mudança');
  assert.equal(situacao(orc({ status: 'aprovado' }), agora).t, 'Aprovado');
  assert.equal(situacao(orc({ status: 'aprovado', avisou_pagamento_em: agora }), agora).t, 'Avisou que pagou: confira');
  assert.equal(situacao(orc({ status: 'pago' }), agora).t, 'Pago');
  assert.equal(situacao(orc({ status: 'recusado' }), agora).t, 'Recusado');
  assert.equal(situacao(orc({ criado_em: new Date('2026-11-01T12:00:00Z') }), agora).t, 'Validade vencida');
});

test('grupos dos filtros', () => {
  assert.equal(grupo(orc({ status: 'ajuste' }), agora), 'esperando');
  assert.equal(grupo(orc({ status: 'aprovado' }), agora), 'aprovados');
  assert.equal(grupo(orc({ status: 'pago' }), agora), 'pagos');
  assert.equal(grupo(orc({ status: 'recusado' }), agora), null);
  assert.equal(grupo(orc({ criado_em: new Date('2026-11-01T12:00:00Z') }), agora), null);
});

test('pendências na ordem de urgência', () => {
  const lista = [
    orc({ cliente: 'Recente', criado_em: new Date('2026-12-16T10:00:00Z') }), // criado há menos de um dia: ainda não é pendência
    orc({ cliente: 'Não abriu', criado_em: new Date('2026-12-13T12:00:00Z') }),
    orc({ cliente: 'Abriu e sumiu', criado_em: new Date('2026-12-10T12:00:00Z'), visto_em: new Date('2026-12-12T12:00:00Z') }),
    orc({ cliente: 'Abriu ontem', criado_em: new Date('2026-12-10T12:00:00Z'), visto_em: new Date('2026-12-15T20:00:00Z') }),
    orc({ cliente: 'Amanhã', status: 'aprovado', agenda: '2026-12-17T09:00' }),
    orc({ cliente: 'Hoje', status: 'aprovado', agenda: '2026-12-16T15:00' }),
    orc({ cliente: 'Já confirmado', status: 'aprovado', agenda: '2026-12-16T08:00', confirmado_em: agora }),
    orc({ cliente: 'Passou', status: 'aprovado', agenda: '2026-12-14T09:00' }),
    orc({ cliente: 'Sinal', status: 'aprovado', sinal: 30, aprovado_em: new Date('2026-12-14T12:00:00Z') }),
    orc({ cliente: 'Sinal agora', status: 'aprovado', sinal: 30, aprovado_em: new Date('2026-12-16T12:00:00Z') }),
    orc({ cliente: 'Mudança', status: 'ajuste' }),
    orc({ cliente: 'Pagou', status: 'aprovado', avisou_pagamento_em: agora }),
    orc({ cliente: 'Pago', status: 'pago', agenda: '2026-12-16T09:00' }),
    orc({ cliente: 'Vencido', criado_em: new Date('2026-11-01T12:00:00Z') }),
  ];
  const p = pendencias(lista, agora);
  assert.deepEqual(
    p.map((x) => `${x.tipo}:${x.o.cliente}`),
    ['conferir:Pagou', 'mudanca:Mudança', 'confirmar:Hoje', 'confirmar:Amanhã', 'cobrar_servico:Passou', 'cobrar_sinal:Sinal', 'nao_abriu:Não abriu', 'sem_resposta:Abriu e sumiu'],
  );
  const c = p.find((x) => x.tipo === 'confirmar');
  assert.equal(c && c.tipo === 'confirmar' && c.quando, 'Hoje');
});

test('sem WhatsApp do cliente, não pede para confirmar', () => {
  const p = pendencias([orc({ status: 'aprovado', agenda: '2026-12-17T09:00', tel: '' })], agora);
  assert.equal(p.length, 0);
});

test('saudação no horário de Brasília', () => {
  assert.equal(saudacao(new Date('2026-12-16T13:00:00Z')), 'Bom dia');
  assert.equal(saudacao(new Date('2026-12-16T18:00:00Z')), 'Boa tarde');
  assert.equal(saudacao(new Date('2026-12-17T01:00:00Z')), 'Boa noite');
});

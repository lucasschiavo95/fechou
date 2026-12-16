import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arquivoIcs, hojeEmBrasilia, lerAgenda, mensagemConfirmar, montarAgenda, somarDias, tituloDoDia } from './agenda';
import type { Orcamento } from './orc';

let n = 0;
const orc = (o: Record<string, unknown>) =>
  ({
    id: 'id-' + ++n, numero: n, token: 't', cliente: 'Ana Souza', tel: '(11) 5550-1234', validade: 15, agenda: '', endereco: '', obs: '',
    itens: [{ d: 'Troca de tomadas', q: 6, v: 35 }, { d: 'Chuveiro', q: 1, v: 120 }], desconto: 0, sinal: 0, status: 'aprovado',
    criado_em: new Date('2026-12-01T12:00:00Z'), visto_em: null, aprovado_em: null, sinal_pago_em: null, pago_em: null, avisou_pagamento_em: null, confirmado_em: null,
    ...o,
  }) as unknown as Orcamento;

test('lê só datas completas', () => {
  assert.deepEqual(lerAgenda('2026-12-18T09:00'), { dia: '2026-12-18', hora: '09:00' });
  assert.equal(lerAgenda(''), null);
  assert.equal(lerAgenda('2026-12-18'), null);
  assert.equal(lerAgenda('2026-12-18T09:00:00'), null);
});

test('o dia de hoje segue Brasília', () => {
  // 01:30 em UTC do dia 17 ainda é 22:30 do dia 16 em Brasília.
  assert.equal(hojeEmBrasilia(new Date('2026-12-17T01:30:00Z')), '2026-12-16');
  assert.equal(hojeEmBrasilia(new Date('2026-12-17T03:00:00Z')), '2026-12-17');
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(somarDias('2028-03-01', -1), '2028-02-29');
});

test('nomes dos dias', () => {
  assert.equal(tituloDoDia('2026-12-16', '2026-12-16'), 'Hoje');
  assert.equal(tituloDoDia('2026-12-17', '2026-12-16'), 'Amanhã');
  assert.equal(tituloDoDia('2026-12-15', '2026-12-16'), 'Ontem');
  assert.equal(tituloDoDia('2026-12-18', '2026-12-16'), 'sexta-feira, 18 de dezembro');
  assert.equal(tituloDoDia('2027-01-04', '2026-12-16'), 'segunda-feira, 4 de janeiro de 2027');
});

test('monta a agenda', () => {
  const agora = new Date('2026-12-16T13:00:00Z'); // 10:00 em Brasília
  const a = montarAgenda(
    [
      orc({ cliente: 'Hoje cedo', agenda: '2026-12-16T08:00' }), // já passou a hora, mas é hoje: fica em próximos
      orc({ cliente: 'Sexta B', agenda: '2026-12-18T14:00' }),
      orc({ cliente: 'Sexta A', agenda: '2026-12-18T09:00', status: 'aberto' }),
      orc({ cliente: 'Recusado', agenda: '2026-12-18T10:00', status: 'recusado' }),
      orc({ cliente: 'Longe', agenda: '2027-01-10T09:00' }),
      orc({ cliente: 'Ontem sem pagar', agenda: '2026-12-15T09:00' }),
      orc({ cliente: 'Ontem pago', agenda: '2026-12-15T11:00', status: 'pago' }),
      orc({ cliente: 'Rascunho velho', agenda: '2026-12-10T09:00', status: 'aberto' }),
      orc({ cliente: 'Sem data' }),
      orc({ cliente: 'Em aberto sem data', status: 'aberto' }),
    ],
    agora,
  );
  assert.equal(a.hoje, '2026-12-16');
  assert.deepEqual(a.semana.map((d) => d.n), [1, 0, 2, 0, 0, 0, 0]);
  assert.deepEqual(a.proximos.map((d) => [d.dia, d.servicos.map((o) => o.cliente)]), [
    ['2026-12-16', ['Hoje cedo']],
    ['2026-12-18', ['Sexta A', 'Sexta B']],
    ['2027-01-10', ['Longe']],
  ]);
  assert.deepEqual(a.passados.map((d) => d.servicos.map((o) => o.cliente)), [['Ontem sem pagar']]);
  assert.deepEqual(a.semData.map((o) => o.cliente), ['Sem data']);
});

test('mensagem de confirmação', () => {
  const t = mensagemConfirmar(orc({ agenda: '2026-12-18T09:00', endereco: 'Rua das Acácias, 120' }), 'Carlos Lima');
  assert.equal(t, 'Olá Ana, tudo bem? Confirmando o serviço de sexta-feira, 18 de dezembro, às 09:00, em Rua das Acácias, 120. Se surgir algum imprevisto, me avise por aqui.\nCarlos Lima');
  assert.equal(mensagemConfirmar(orc({}), 'X'), '');
});

test('arquivo de calendário', () => {
  const o = orc({
    id: 'abc', numero: 7, agenda: '2026-12-18T22:30', endereco: 'Rua A, 1; fundos',
    itens: [{ d: 'Instalação de ventilador de teto com acabamento, fiação nova e suporte reforçado na laje', q: 2, v: 150 }],
  });
  const ics = arquivoIcs(o, { para: 'profissional', nomeDoProfissional: 'Carlos', link: 'https://x.dev/o/t', agora: new Date('2026-12-16T13:00:00Z') })!;
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  // 22:30 em Brasília é 01:30 do dia seguinte em UTC.
  assert.match(ics, /\r\nDTSTART:20261219T013000Z\r\n/);
  assert.match(ics, /\r\nDTEND:20261219T033000Z\r\n/);
  assert.match(ics, /\r\nUID:abc-profissional@fechou\r\n/);
  assert.match(ics, /\r\nLOCATION:Rua A\\, 1\\; fundos\r\n/);
  const linhas = ics.split('\r\n');
  for (const l of linhas) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  // Desdobrar devolve o texto original.
  const desdobrado = ics.replace(/\r\n /g, '');
  assert.match(desdobrado, /DESCRIPTION:Orçamento nº 0007 · R\$\s300\\,00\\n2 x Instalação de ventilador de teto com acabamento\\, fiação nova e suporte reforçado na laje\\nWhatsApp do cliente: \(11\) 5550-1234\\nhttps:\/\/x.dev\/o\/t/);
  const cli = arquivoIcs(o, { para: 'cliente', nomeDoProfissional: 'Carlos', telefoneDoProfissional: '11999990000', link: '', agora: new Date() })!;
  assert.match(cli, /SUMMARY:Serviço com Carlos/);
  assert.doesNotMatch(cli, /5550-1234/);
  assert.equal(arquivoIcs(orc({}), { para: 'cliente', nomeDoProfissional: '', link: '', agora: new Date() }), null);
});

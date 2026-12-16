import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc16, normalizarChave, pixCopiaECola } from './pix';
import { devido, etapa, totais, valorSinal } from './orc';

test('CRC16 confere com o valor de referência (CCITT-FALSE)', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('chave de celular ganha +55', () => {
  assert.equal(normalizarChave('cel', '(11) 95550-9876'), '+5511955509876');
  assert.equal(normalizarChave('cel', '+55 11 95550-9876'), '+5511955509876');
  assert.equal(normalizarChave('doc', '123.456.789-09'), '12345678909');
});

test('Pix copia e cola tem valor, nome sem acento e CRC válido', () => {
  const s = pixCopiaECola({ chave: '+5511955509876', nome: 'João Pereira', cidade: 'São Paulo', valor: 107.67, txid: 'ORC0007S' });
  assert.match(s, /^000201/);
  assert.ok(s.includes('5406107.67'));
  assert.ok(s.includes('5912JOAO PEREIRA'));
  assert.ok(s.includes('6009SAO PAULO'));
  assert.equal(s.slice(-4), crc16(s.slice(0, -4)));
});

test('sinal e restante somam o total', () => {
  const o = { itens: [{ d: 'Tomadas', q: 6, v: 35 }, { d: 'Chuveiro', q: 1, v: 120 }, { d: 'Disjuntor', q: 1, v: 48.9 }], desconto: 20, sinal: 30, status: 'aberto' as const, sinal_pago_em: null };
  assert.equal(totais(o).total, 358.9);
  assert.equal(valorSinal(o), 107.67);
  assert.equal(etapa(o), 'sinal');
  assert.equal(devido(o), 107.67);
  const depois = { ...o, status: 'aprovado' as const, sinal_pago_em: new Date() };
  assert.equal(etapa(depois), 'restante');
  assert.equal(devido(depois), 251.23);
});

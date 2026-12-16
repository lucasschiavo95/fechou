import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirChave, crc16, pixCopiaECola } from './pix';
import { devido, etapa, totais, valorSinal } from './orc';

test('CRC16 confere com o valor de referência (CCITT-FALSE)', () => {
  assert.equal(crc16('123456789'), '29B1');
});

const chave = (tipo: string, k: string) => {
  const r = conferirChave(tipo, k);
  return r.ok ? r.chave : 'ERRO: ' + r.erro;
};

test('celular ganha +55 e precisa de DDD e do 9', () => {
  assert.equal(chave('cel', '(11) 95550-9876'), '+5511955509876');
  assert.equal(chave('cel', '+55 11 95550-9876'), '+5511955509876');
  assert.equal(chave('cel', '011 95550-9876'), '+5511955509876');
  assert.match(chave('cel', '(11) 5550-9876'), /^ERRO/);
  assert.match(chave('cel', '95550-9876'), /^ERRO/);
  assert.match(chave('cel', '+1 415 555 0100'), /Brasil/);
});

test('CPF e CNPJ conferem os dígitos verificadores', () => {
  assert.equal(chave('doc', '123.456.789-09'), '12345678909');
  assert.equal(chave('doc', '529.982.247-25'), '52998224725');
  assert.match(chave('doc', '529.982.247-24'), /CPF não existe/);
  assert.match(chave('doc', '111.111.111-11'), /CPF não existe/);
  assert.match(chave('doc', '1234567890'), /11 números/);
  assert.equal(chave('doc', '11.222.333/0001-81'), '11222333000181');
  assert.match(chave('doc', '11.222.333/0001-82'), /CNPJ não existe/);
  assert.equal(chave('doc', '12.abc.345/01de-35'), '12ABC34501DE35');
  assert.match(chave('doc', '12.ABC.345/01DE-36'), /CNPJ não existe/);
});

test('e-mail e chave aleatória', () => {
  assert.equal(chave('email', ' Maria.Silva@Gmail.com '), 'maria.silva@gmail.com');
  assert.match(chave('email', 'maria@gmail'), /^ERRO/);
  assert.equal(chave('evp', '123E4567-E89B-12D3-A456-426614174000'), '123e4567-e89b-12d3-a456-426614174000');
  assert.equal(chave('evp', '123e4567e89b12d3a456426614174000'), '123e4567-e89b-12d3-a456-426614174000');
  assert.match(chave('evp', '123e4567-e89b'), /^ERRO/);
});

test('sugere o tipo certo quando a chave é de outro tipo', () => {
  assert.match(chave('cel', 'joao@gmail.com'), /Mude o tipo da chave para "E-mail"/);
  assert.match(chave('email', '123.456.789-09'), /CPF ou CNPJ/);
  assert.equal(chave('cel', ''), '');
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

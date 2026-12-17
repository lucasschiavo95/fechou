import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contraste, tintaSobre } from './format';

// As cores que o profissional pode escolher para o orçamento (Meus dados).
const CORES = ['#ffcc29', '#f26b1d', '#d62828', '#1f5fbf', '#0e7c86', '#237a32', '#111111'];

test('texto sobre cada cor do orçamento passa de 4,5 de contraste', () => {
  for (const c of CORES) assert.ok(contraste(tintaSobre(c), c) >= 4.5, `${c}: ${contraste(tintaSobre(c), c).toFixed(2)}`);
});

test('laranja usa texto preto; azul e preto usam branco', () => {
  assert.equal(tintaSobre('#f26b1d'), '#111111');
  assert.equal(tintaSobre('#1f5fbf'), '#ffffff');
  assert.equal(tintaSobre('#111111'), '#ffffff');
  assert.equal(tintaSobre('#ffcc29'), '#111111');
});

test('contraste conhecido: preto e branco dão 18,9', () => {
  assert.equal(contraste('#111111', '#ffffff').toFixed(1), '18.9');
});

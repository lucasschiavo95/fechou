import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reaisPorExtenso } from './extenso';

test('valores por extenso como num recibo', () => {
  const casos: [number, string][] = [
    [0, 'zero reais'],
    [0.01, 'um centavo'],
    [0.9, 'noventa centavos'],
    [1, 'um real'],
    [21, 'vinte e um reais'],
    [100, 'cem reais'],
    [101, 'cento e um reais'],
    [115, 'cento e quinze reais'],
    [358.9, 'trezentos e cinquenta e oito reais e noventa centavos'],
    [107.67, 'cento e sete reais e sessenta e sete centavos'],
    [1000, 'mil reais'],
    [1001, 'mil e um reais'],
    [1500, 'mil e quinhentos reais'],
    [2020, 'dois mil e vinte reais'],
    [1234.56, 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos'],
    [100000, 'cem mil reais'],
    [215300, 'duzentos e quinze mil e trezentos reais'],
    [1_000_000, 'um milhão de reais'],
    [2_500_000, 'dois milhões e quinhentos mil reais'],
    [1_000_001.5, 'um milhão e um reais e cinquenta centavos'],
  ];
  for (const [v, t] of casos) assert.equal(reaisPorExtenso(v), t, String(v));
});

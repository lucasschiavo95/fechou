// Valor por extenso em reais, como se escreve num recibo: "trezentos e cinquenta e oito reais e noventa centavos".

const UNID = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CEM = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

// 1 a 999
function ate999(n: number): string {
  if (n === 100) return 'cem';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CEM[c]);
  if (r < 20) {
    if (r) partes.push(UNID[r]);
  } else {
    partes.push(DEZ[Math.floor(r / 10)] + (r % 10 ? ' e ' + UNID[r % 10] : ''));
  }
  return partes.join(' e ');
}

// Número inteiro até 999.999.999
export function inteiroPorExtenso(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'zero';
  const grupos = [
    { v: Math.floor(n / 1_000_000) % 1000, nome: (v: number) => (v === 1 ? 'um milhão' : `${ate999(v)} milhões`) },
    { v: Math.floor(n / 1000) % 1000, nome: (v: number) => (v === 1 ? 'mil' : `${ate999(v)} mil`) },
    { v: n % 1000, nome: (v: number) => ate999(v) },
  ].filter((g) => g.v > 0);
  // O último grupo entra com "e" quando é menor que cem ou uma centena redonda: "mil e quinhentos", "dois mil e vinte".
  return grupos
    .map((g, i) => {
      const t = g.nome(g.v);
      if (i === 0) return t;
      const ultimo = i === grupos.length - 1;
      return (ultimo && (g.v < 100 || g.v % 100 === 0) ? ' e ' : ' ') + t;
    })
    .join('');
}

export function reaisPorExtenso(valor: number): string {
  const centavosTotal = Math.round(Math.abs(Number(valor) || 0) * 100);
  const reais = Math.floor(centavosTotal / 100);
  const centavos = centavosTotal % 100;
  const partes: string[] = [];
  if (reais > 0) {
    const t = inteiroPorExtenso(reais);
    // "um milhão de reais", "dois milhões de reais": só quando termina em milhão redondo
    const de = reais % 1_000_000 === 0 ? ' de' : '';
    partes.push(`${t}${de} ${reais === 1 ? 'real' : 'reais'}`);
  }
  if (centavos > 0) partes.push(`${inteiroPorExtenso(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
  return partes.join(' e ') || 'zero reais';
}

// Números como o brasileiro digita: "1.234,56" ou "1234.56".
export const num2 = (v: number) => (v ? Number(v).toFixed(2).replace('.', ',') : '');

export const ler = (s: string) => {
  let t = String(s ?? '').trim().replace(/[^\d,.\-]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
};

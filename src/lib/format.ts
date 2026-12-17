const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const TZ = 'America/Sao_Paulo';

export const dinheiro = (v: number) => BRL.format(Number(v) || 0);

export const data = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString('pt-BR', { timeZone: TZ }) : '';

export const dataHora = (d: Date | string | null) =>
  d
    ? new Date(d).toLocaleString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '';

// "2026-12-18T09:00" (horário local digitado no formulário) para "sex., 18/12 às 09:00"
export function agendaTexto(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s || '');
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  const dia = d.toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit' });
  return `${dia} às ${m[4]}:${m[5]}`;
}

export const iniciais = (n: string) =>
  (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();

export function corValida(c: string) {
  return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#ffcc29';
}

// Luminância relativa (WCAG) de uma cor #rrggbb.
function luz(c: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(corValida(c).slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// Texto sobre a cor do profissional: preto ou branco, o que for mais legível.
export function tintaSobre(c: string) {
  return contraste('#111111', c) >= contraste('#ffffff', c) ? '#111111' : '#ffffff';
}

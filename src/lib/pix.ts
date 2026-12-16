// Monta o "Pix copia e cola" (BR Code estático) no padrão EMV do Banco Central.

export type TipoChave = 'cel' | 'doc' | 'email' | 'evp';

export const ascii = (s: string) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim();

const campo = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;

export function crc16(s: string) {
  let c = 0xffff;
  for (let k = 0; k < s.length; k++) {
    c ^= s.charCodeAt(k) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

export function normalizarChave(tipo: TipoChave | string, chave: string) {
  const k = String(chave || '').trim();
  const dig = k.replace(/\D/g, '');
  if (tipo === 'cel') {
    let d = dig;
    if (d.startsWith('55') && d.length > 11) d = d.slice(2);
    return d ? '+55' + d : '';
  }
  if (tipo === 'doc') return dig;
  if (tipo === 'email') return k.toLowerCase();
  return k;
}

export function pixCopiaECola(o: { chave: string; nome: string; cidade: string; valor: number; txid: string }) {
  if (!o.chave) return '';
  const nome = ascii(o.nome).toUpperCase().slice(0, 25) || 'RECEBEDOR';
  const cidade = ascii(o.cidade).toUpperCase().slice(0, 15) || 'BRASIL';
  const txid = ascii(o.txid).replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  let s =
    campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', o.chave)) +
    campo('52', '0000') +
    campo('53', '986');
  if (o.valor > 0) s += campo('54', o.valor.toFixed(2));
  s += campo('58', 'BR') + campo('59', nome) + campo('60', cidade) + campo('62', campo('05', txid)) + '6304';
  return s + crc16(s);
}

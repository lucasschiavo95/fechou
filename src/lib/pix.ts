// Monta o "Pix copia e cola" (BR Code estático) no padrão EMV do Banco Central.

export type TipoChave = 'cel' | 'doc' | 'email' | 'evp';

export const ascii = (s: string) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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

export const NOME_TIPO: Record<TipoChave, string> = { cel: 'Celular', doc: 'CPF ou CNPJ', email: 'E-mail', evp: 'Chave aleatória' };

export type Conferencia = { ok: true; chave: string } | { ok: false; erro: string };

function cpfOk(d: string) {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

// Vale para o CNPJ só de números e para o alfanumérico (emitido desde julho de 2026).
function cnpjOk(c: string) {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const dv = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let s = 0;
    for (let i = 0; i < n; i++) s += (c.charCodeAt(i) - 48) * pesos[i];
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(c[12]) && dv(13) === Number(c[13]);
}

function conferirTipo(tipo: TipoChave, k: string): Conferencia {
  if (tipo === 'cel') {
    let d = k.replace(/\D/g, '');
    if (k.startsWith('+')) {
      if (!d.startsWith('55')) return { ok: false, erro: 'O Pix só aceita celular do Brasil (+55).' };
      d = d.slice(2);
    } else if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
    if (d.length === 12 && d.startsWith('0')) d = d.slice(1);
    if (!/^[1-9]{2}9\d{8}$/.test(d)) return { ok: false, erro: 'Digite o celular com DDD e o 9 na frente, por exemplo (11) 98765-4321.' };
    return { ok: true, chave: '+55' + d };
  }
  if (tipo === 'doc') {
    const c = k.toUpperCase().replace(/[\s./-]/g, '');
    if (/^\d{11}$/.test(c)) return cpfOk(c) ? { ok: true, chave: c } : { ok: false, erro: 'Esse CPF não existe. Confira os números.' };
    if (c.length === 14) return cnpjOk(c) ? { ok: true, chave: c } : { ok: false, erro: 'Esse CNPJ não existe. Confira os números e letras.' };
    return { ok: false, erro: 'O CPF tem 11 números e o CNPJ tem 14 caracteres.' };
  }
  if (tipo === 'email') {
    const e = k.toLowerCase();
    if (e.length > 77 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e)) return { ok: false, erro: 'Esse e-mail não parece válido.' };
    return { ok: true, chave: e };
  }
  const h = k.toLowerCase().replace(/-/g, '');
  if (!/^[0-9a-f]{32}$/.test(h)) return { ok: false, erro: 'A chave aleatória tem 32 letras e números, no formato 1a2b3c4d-1a2b-1a2b-1a2b-1a2b3c4d5e6f.' };
  return { ok: true, chave: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` };
}

// Confere e padroniza a chave. Uma chave errada gera um QR Code que o banco do cliente recusa.
export function conferirChave(tipo: string, chave: string): Conferencia {
  const k = String(chave || '').trim();
  if (!k) return { ok: true, chave: '' };
  const t: TipoChave = tipo in NOME_TIPO ? (tipo as TipoChave) : 'cel';
  const r = conferirTipo(t, k);
  if (r.ok) return r;
  // Celular e CPF podem ter os mesmos 11 números: entre os dois, só a mensagem do tipo escolhido.
  const numerico = (x: TipoChave) => x === 'cel' || x === 'doc';
  const outros = (Object.keys(NOME_TIPO) as TipoChave[]).filter((o) => o !== t && !(numerico(o) && numerico(t)) && conferirTipo(o, k).ok);
  if (outros.length === 1) return { ok: false, erro: `Isso parece ${outros[0] === 'doc' ? 'um CPF ou CNPJ' : outros[0] === 'email' ? 'um e-mail' : outros[0] === 'cel' ? 'um celular' : 'uma chave aleatória'}. Mude o tipo da chave para "${NOME_TIPO[outros[0]]}".` };
  return r;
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

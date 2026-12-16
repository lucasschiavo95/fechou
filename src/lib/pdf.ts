import 'server-only';
import PDFDocument, { registerStdFonts } from 'pdfkit';
// As fontes entram no código por import: na Vercel a função não leva a pasta de dados do pdfkit,
// e sem isto o PDF falha com "Cannot load the standard font Helvetica".
import Helvetica from 'pdfkit/standard-fonts/Helvetica';
import HelveticaBold from 'pdfkit/standard-fonts/HelveticaBold';
import QRCode from 'qrcode';
import { pixDoOrcamento, type Documento } from './cobranca';
import { reaisPorExtenso } from './extenso';
import { agendaTexto, corValida, data, dinheiro, iniciais, tintaSobre } from './format';
import { numero, totais, validoAte, valorSinal, type Orcamento, type Perfil } from './orc';

registerStdFonts(Helvetica, HelveticaBold);

// PDFs do orçamento, do recibo do sinal e do recibo final, em A4.

const M = 48; // margem
const L = 595.28 - M * 2; // largura útil
const TINTA = '#111111';
const CINZA = '#55554f';
const LINHA = '#e3e3dd';

// As fontes padrão do PDF só têm os caracteres do português ocidental (WinAnsi).
// Acentos e símbolos comuns passam; setas viram "->"; emoji somem; letras de outros alfabetos viram "?".
const EXTRA = new Set(['€', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', 'Ž', '‘', '’', '“', '”', '•', '–', '—', '˜', '™', 'š', '›', 'œ', 'ž', 'Ÿ']);
const TROCA: Record<string, string> = { '→': '->', '←': '<-', '⇒': '=>', '≥': '>=', '≤': '<=', '✓': 'ok', '✔': 'ok' };
const cabe = (c: string) => {
  const n = c.codePointAt(0)!;
  return (n >= 0x20 && n <= 0x7e) || (n >= 0xa0 && n <= 0xff) || EXTRA.has(c) || c === '\n';
};
function t(s: unknown) {
  return [...String(s ?? '')]
    .map((c) => {
      if (cabe(c)) return c;
      if (TROCA[c]) return TROCA[c];
      if (/\p{L}/u.test(c)) {
        const base = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return base && [...base].every(cabe) ? base : '?';
      }
      return ''; // emoji, variações e outros símbolos
    })
    .join('')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +$/gm, '');
}
// "Troca de tomadas" vira "troca de tomadas" no meio da frase; siglas como "TV" ficam.
const minuscula = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
// O Intl usa espaço não separável em "R$ 10,00"; troca por espaço comum.
const r$ = (v: number) => dinheiro(v).replace(/[\u00a0\u202f]/g, ' ');

const dataLonga = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long', year: 'numeric' }) : '';

type Dono = Pick<Perfil, 'nome' | 'prof' | 'cidade' | 'whats' | 'cor' | 'pix_tipo' | 'pix_chave' | 'pix_nome'>;

export const nomeArquivo = (o: Orcamento, doc: Documento) =>
  `${doc === 'orcamento' ? 'orcamento' : doc === 'sinal' ? 'recibo-sinal' : 'recibo'}-${numero(o.numero)}.pdf`;

export async function gerarPdf(o: Orcamento, dono: Dono, doc: Documento, link: string): Promise<Buffer> {
  const pdf = new PDFDocument({
    size: 'A4',
    bufferPages: true,
    margins: { top: M, bottom: M, left: M, right: M },
    info: { Title: t(`${doc === 'orcamento' ? 'Orçamento' : 'Recibo'} nº ${numero(o.numero)} - ${dono.nome}`), Author: t(dono.nome), Creator: 'Fechou' },
  });
  const partes: Buffer[] = [];
  pdf.on('data', (c: Buffer) => partes.push(c));
  const fim = new Promise<Buffer>((ok) => pdf.on('end', () => ok(Buffer.concat(partes))));

  const cor = corValida(dono.cor);
  const { sub, total } = totais(o);
  const sinal = valorSinal(o);
  const titulo = doc === 'orcamento' ? 'ORÇAMENTO' : doc === 'sinal' ? 'RECIBO DE SINAL' : 'RECIBO';
  const dataDoc = doc === 'recibo' ? o.pago_em : doc === 'sinal' ? o.sinal_pago_em : o.criado_em;

  // Faixa de cor e cabeçalho
  pdf.rect(0, 0, 595.28, 10).fill(cor);
  const topo = M;
  pdf.circle(M + 20, topo + 20, 20).fill(cor);
  pdf.fillColor(tintaSobre(cor)).font('Helvetica-Bold').fontSize(14).text(t(iniciais(dono.nome)), M, topo + 13, { width: 40, align: 'center' });
  pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(15).text(t(dono.nome || 'Prestador'), M + 52, topo + 4, { width: 270 });
  const contato = [dono.prof, dono.cidade, dono.whats && `WhatsApp ${dono.whats}`].filter(Boolean).join(' · ');
  if (contato) pdf.fillColor(CINZA).font('Helvetica').fontSize(9.5).text(t(contato), M + 52, pdf.y + 2, { width: 270 });
  pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(16).text(t(titulo), M + 300, topo + 4, { width: L - 300, align: 'right' });
  pdf.fillColor(CINZA).font('Helvetica').fontSize(9.5).text(t(`nº ${numero(o.numero)} · ${data(dataDoc)}`), M + 300, pdf.y + 2, { width: L - 300, align: 'right' });
  let y = Math.max(pdf.y, topo + 44) + 18;
  pdf.moveTo(M, y).lineTo(M + L, y).lineWidth(0.8).strokeColor(LINHA).stroke();
  y += 14;

  if (doc !== 'orcamento') {
    // Texto do recibo, com o valor por extenso
    const valor = doc === 'sinal' ? sinal : total;
    pdf.roundedRect(M, y, L, 54, 6).fill('#f5f5f0');
    pdf.fillColor(CINZA).font('Helvetica').fontSize(9.5).text(doc === 'sinal' ? 'Valor do sinal recebido' : 'Valor recebido', M + 16, y + 10);
    pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(22).text(t(r$(valor)), M + 16, y + 23);
    y += 72;
    const resumo = o.itens.filter((i) => i.d.trim()).map((i) => minuscula(i.d.trim()) + (i.q !== 1 ? ` (${String(i.q).replace('.', ',')})` : '')).join(', ');
    const referente =
      doc === 'sinal'
        ? `ao sinal de ${o.sinal}% do orçamento nº ${numero(o.numero)}, no valor total de ${r$(total)}${resumo ? ` (${resumo})` : ''}. Restante a pagar: ${r$(total - sinal)}`
        : `${resumo ? `aos serviços: ${resumo}, ` : 'aos serviços '}conforme o orçamento nº ${numero(o.numero)}`;
    pdf.fillColor(TINTA).font('Helvetica').fontSize(11.5).text(
      t(`Recebi de ${o.cliente || 'cliente'} a quantia de ${r$(valor)} (${reaisPorExtenso(valor)}), referente ${referente}.`),
      M, y, { width: L, lineGap: 4, align: 'justify' },
    );
    if (o.agenda || o.endereco) pdf.moveDown(0.6).fillColor(CINZA).fontSize(10).text(t([o.agenda && `Serviço em ${agendaTexto(o.agenda)}`, o.endereco].filter(Boolean).join(' · ')), { width: L });
    pdf.moveDown(1.4).fillColor(TINTA).fontSize(11.5).text(t(`${dono.cidade ? dono.cidade + ', ' : ''}${dataLonga(dataDoc)}.`), { width: L });
    // Assinatura
    y = pdf.y + 56;
    pdf.moveTo(M + L / 2 - 120, y).lineTo(M + L / 2 + 120, y).lineWidth(0.8).strokeColor('#999999').stroke();
    pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(11).text(t(dono.nome || ''), M, y + 6, { width: L, align: 'center' });
    if (dono.prof) pdf.fillColor(CINZA).font('Helvetica').fontSize(9.5).text(t(dono.prof), { width: L, align: 'center' });
    rodape(pdf, link, 'Veja este recibo também pelo link: ');
    paginar(pdf, o);
    pdf.end();
    return fim;
  }

  // Para quem e quando
  pdf.fillColor(CINZA).font('Helvetica').fontSize(9).text('PARA', M, y);
  pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(12).text(t(o.cliente || 'Cliente'), M, pdf.y + 2, { width: L });
  const quando = [o.agenda && `Serviço marcado para ${agendaTexto(o.agenda)}`, o.endereco].filter(Boolean).join(' · ');
  if (quando) pdf.fillColor(TINTA).font('Helvetica').fontSize(10).text(t(quando), { width: L });
  y = pdf.y + 16;

  // Tabela de itens
  const col = { d: M, q: M + L - 230, v: M + L - 170, s: M + L - 80 };
  const cab = () => {
    pdf.fillColor(CINZA).font('Helvetica-Bold').fontSize(8.5);
    pdf.text('SERVIÇO OU MATERIAL', col.d, y, { width: col.q - col.d - 8 });
    pdf.text('QTD.', col.q, y, { width: 50, align: 'right' });
    pdf.text('VALOR', col.v, y, { width: 80, align: 'right' });
    pdf.text('SUBTOTAL', col.s, y, { width: 80, align: 'right' });
    y += 14;
    pdf.moveTo(M, y).lineTo(M + L, y).lineWidth(1.2).strokeColor(TINTA).stroke();
    y += 6;
  };
  cab();
  pdf.font('Helvetica').fontSize(10.5);
  for (const i of o.itens) {
    const h = Math.max(pdf.heightOfString(t(i.d || '-'), { width: col.q - col.d - 8 }), 13);
    if (y + h + 10 > 841.89 - M - 40) {
      pdf.addPage();
      y = M;
      cab();
      pdf.font('Helvetica').fontSize(10.5);
    }
    pdf.fillColor(TINTA).font('Helvetica').fontSize(10.5);
    pdf.text(t(i.d || '-'), col.d, y, { width: col.q - col.d - 8 });
    pdf.text(t(String(i.q).replace('.', ',')), col.q, y, { width: 50, align: 'right' });
    pdf.text(t(r$(i.v)), col.v, y, { width: 80, align: 'right' });
    pdf.text(t(r$(i.q * i.v)), col.s, y, { width: 80, align: 'right' });
    y += h + 7;
    pdf.moveTo(M, y - 3).lineTo(M + L, y - 3).lineWidth(0.6).strokeColor(LINHA).stroke();
  }

  // Totais
  y += 6;
  if (y > 841.89 - M - 160) { pdf.addPage(); y = M; }
  if (o.desconto > 0) {
    pdf.fillColor(CINZA).font('Helvetica').fontSize(10).text(t(`Subtotal ${r$(sub)} · desconto ${r$(o.desconto)}`), M, y, { width: L, align: 'right' });
    y = pdf.y + 4;
  }
  pdf.fillColor(CINZA).font('Helvetica').fontSize(10).text('Total', M, y, { width: L, align: 'right' });
  pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(22).text(t(r$(total)), M, pdf.y + 1, { width: L, align: 'right' });
  y = pdf.y + 8;
  const notas: string[] = [];
  if (o.sinal > 0) {
    notas.push(o.sinal_pago_em
      ? `Sinal de ${r$(sinal)} recebido em ${data(o.sinal_pago_em)}. Restante: ${r$(total - sinal)}.`
      : `Sinal de ${o.sinal}% para confirmar: ${r$(sinal)}.${o.sinal < 100 ? ` Restante ao terminar: ${r$(total - sinal)}.` : ''}`);
  }
  notas.push(`Válido até ${data(validoAte(o))}.`);
  pdf.fillColor(TINTA).font('Helvetica').fontSize(10).text(t(notas.join(' ')), M, y, { width: L });
  if (o.obs) pdf.moveDown(0.6).fillColor(TINTA).fontSize(10).text(t(o.obs), { width: L });
  y = pdf.y + 18;

  // Pix
  const pix = pixDoOrcamento(o, dono);
  if (pix.codigo) {
    const altura = 150;
    if (y + altura > 841.89 - M - 30) { pdf.addPage(); y = M; }
    pdf.roundedRect(M, y, L, altura, 8).fill('#f5f5f0');
    const qr = await QRCode.toBuffer(pix.codigo, { type: 'png', margin: 1, width: 360, errorCorrectionLevel: 'M' });
    pdf.image(qr, M + 14, y + 14, { width: 122, height: 122 });
    const x = M + 152;
    const w = L - 152 - 14;
    pdf.fillColor(CINZA).font('Helvetica').fontSize(9.5).text(t(`PAGUE COM PIX · ${pix.rotulo.toUpperCase()}`), x, y + 16, { width: w });
    pdf.fillColor(TINTA).font('Helvetica-Bold').fontSize(18).text(t(r$(pix.falta)), x, pdf.y + 2, { width: w });
    pdf.fillColor(CINZA).font('Helvetica').fontSize(9).text('Abra o app do banco, escolha Pix e leia o QR Code, ou use o Pix copia e cola:', x, pdf.y + 4, { width: w });
    pdf.fillColor(TINTA).font('Courier').fontSize(7).text(pix.codigo, x, pdf.y + 4, { width: w, lineBreak: true });
    y += altura + 12;
  }
  rodape(pdf, link, 'Para aprovar e pagar pelo celular, abra: ');
  paginar(pdf, o);
  pdf.end();
  return fim;
}

function rodape(pdf: PDFKit.PDFDocument, link: string, frase: string) {
  if (!link) return;
  // Sempre no pé da página; se o conteúdo já chegou lá, vai para uma página nova.
  const pe = 841.89 - M - 26;
  if (pdf.y + 18 > pe) pdf.addPage();
  pdf.fillColor(CINZA).font('Helvetica').fontSize(9).text(frase, M, pe, { continued: true, width: L });
  pdf.fillColor('#1f5fbf').text(link, { link, underline: true, continued: true });
  pdf.fillColor(CINZA).text('  ·  Feito com Fechou', { underline: false });
}

// "Nº 0001 · página 2 de 3", só quando há mais de uma página.
function paginar(pdf: PDFKit.PDFDocument, o: Orcamento) {
  const { start, count } = pdf.bufferedPageRange();
  if (count < 2) return;
  for (let i = start; i < start + count; i++) {
    pdf.switchToPage(i);
    const m = pdf.page.margins.bottom;
    pdf.page.margins.bottom = 0; // escrever no pé sem criar página nova
    pdf.fillColor(CINZA).font('Helvetica').fontSize(8.5).text(t(`Nº ${numero(o.numero)} · página ${i - start + 1} de ${count}`), M, 841.89 - 30, { width: L, align: 'right', lineBreak: false });
    pdf.page.margins.bottom = m;
  }
}

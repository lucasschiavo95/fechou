import { devido, etapa, numero, type Orcamento, type Perfil } from './orc';
import { conferirChave, pixCopiaECola } from './pix';

// O Pix que o cliente deve pagar agora (sinal, restante ou total), igual na página e no PDF.
export function pixDoOrcamento(o: Orcamento, dono: Pick<Perfil, 'pix_tipo' | 'pix_chave' | 'pix_nome' | 'nome' | 'cidade'>) {
  const e = etapa(o);
  const falta = devido(o);
  const conf = conferirChave(dono.pix_tipo, dono.pix_chave);
  const chave = conf.ok ? conf.chave : '';
  const codigo =
    e !== 'pago' && o.status !== 'recusado' && chave && falta > 0
      ? pixCopiaECola({ chave, nome: dono.pix_nome || dono.nome, cidade: dono.cidade, valor: falta, txid: `ORC${numero(o.numero)}${e === 'sinal' ? 'S' : e === 'restante' ? 'R' : ''}` })
      : '';
  const rotulo = e === 'sinal' ? 'Sinal para confirmar' : e === 'restante' ? 'Restante a pagar' : 'Valor a pagar';
  return { codigo, falta, rotulo, etapa: e };
}

export type Documento = 'orcamento' | 'recibo' | 'sinal';

// Quais PDFs existem para o orçamento agora.
export function documentos(o: Orcamento): Documento[] {
  const l: Documento[] = [];
  if (o.status !== 'pago') l.push('orcamento');
  if (Number(o.sinal) > 0 && o.sinal_pago_em) l.push('sinal');
  if (o.status === 'pago') l.push('recibo');
  return l;
}

export const NOME_DOC: Record<Documento, string> = { orcamento: 'Orçamento em PDF', sinal: 'Recibo do sinal em PDF', recibo: 'Recibo em PDF' };

'use client';
import { useState } from 'react';
import { conferirChave, NOME_TIPO, pixCopiaECola, type TipoChave } from '@/lib/pix';
import Copiar from './Copiar';

const EXEMPLO: Record<TipoChave, string> = { cel: '(11) 98765-4321', doc: '000.000.000-00', email: 'voce@email.com', evp: '1234abcd-12ab-34cd-56ef-1234567890ab' };
const OK: Record<TipoChave, string> = { cel: 'Celular válido', doc: 'CPF ou CNPJ válido', email: 'Chave de e-mail válida', evp: 'Chave aleatória válida' };

// Tipo da chave em botões, conferência enquanto digita e o Pix de teste de R$ 1,00.
// Usado no primeiro acesso e em Meus dados, para os dois funcionarem igual.
export default function CamposPix({ inicial, cidade, erro, qrSalvo }: {
  inicial: { pix_tipo: string; pix_chave: string; pix_nome: string };
  cidade: string;
  erro?: string;
  // QR Code do teste da chave já salva: aparece no computador, para ler com o celular.
  qrSalvo?: { svg: string; tipo: string; chave: string };
}) {
  const [tipo, setTipo] = useState<TipoChave>((inicial.pix_tipo in NOME_TIPO ? inicial.pix_tipo : 'cel') as TipoChave);
  const [chave, setChave] = useState(inicial.pix_chave);
  const [nome, setNome] = useState(inicial.pix_nome);
  const [tocou, setTocou] = useState(!!inicial.pix_chave);
  // O erro que veio do servidor vale até a pessoa mexer na chave ou no tipo.
  const [mexeu, setMexeu] = useState(false);
  const c = conferirChave(tipo, chave);
  const valida = c.ok && !!c.chave;
  const msg = (chave.trim() && !c.ok && tocou ? c.erro : '') || (mexeu ? '' : erro) || '';
  const teste = valida ? pixCopiaECola({ chave: c.chave, nome: nome || 'Recebedor', cidade, valor: 1, txid: 'TESTEFECHOU' }) : '';
  const mostraQr = qrSalvo && valida && qrSalvo.tipo === tipo && qrSalvo.chave === c.chave;
  return (
    <>
      <fieldset className="tipos">
        <legend>Tipo de chave</legend>
        {(Object.keys(NOME_TIPO) as TipoChave[]).map((t) => (
          <label key={t}><input type="radio" name="pix_tipo" value={t} checked={tipo === t} onChange={() => { setTipo(t); setMexeu(true); }} /><span>{NOME_TIPO[t]}</span></label>
        ))}
      </fieldset>
      <label htmlFor="pix_chave">Chave Pix</label>
      <input id="pix_chave" name="pix_chave" value={chave} onChange={(x) => { setChave(x.target.value); setMexeu(true); }} onBlur={() => setTocou(true)} placeholder={EXEMPLO[tipo]} autoComplete="off" maxLength={100}
        inputMode={tipo === 'email' ? 'email' : tipo === 'evp' ? 'text' : 'numeric'} aria-invalid={msg ? true : undefined} aria-describedby="estado-chave" />
      <p id="estado-chave" className={valida && !msg ? 'com-ok' : msg ? 'erro' : 'note'} role={msg ? 'alert' : undefined} style={{ marginTop: 6 }}>
        {valida && !msg ? <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg> {OK[tipo]}</> : msg || 'O cliente paga direto para esta chave.'}
      </p>
      <label htmlFor="pix_nome">Nome que aparece no banco</label>
      <input id="pix_nome" name="pix_nome" value={nome} onChange={(x) => setNome(x.target.value)} placeholder="Como está na sua conta" maxLength={60} />
      <p className="note" style={{ marginTop: 4 }}>O cliente confere esse nome antes de pagar.</p>
      <details className="teste-pix">
        <summary><span><b>Teste com R$ 1,00</b><small>Pague para você mesmo e veja o nome que o cliente vai ver.</small></span><span className="btn">Testar</span></summary>
        {teste ? (
          <div>
            <ol className="passos3"><li><span>Toque em <b>Copiar Pix de teste</b></span></li><li><span>No app do banco, escolha <b>Pix copia e cola</b></span></li><li><span>Antes de confirmar, veja se o nome é o seu</span></li></ol>
            {mostraQr && <div className="qr-largo so-largo" dangerouslySetInnerHTML={{ __html: qrSalvo.svg }} role="img" aria-label="QR Code do Pix de teste de R$ 1,00" />}
            <Copiar texto={teste} rotulo="Copiar Pix de teste" feito="Copiado! Agora abra o app do banco" className="grande" />
          </div>
        ) : <p className="note">Digite uma chave válida para fazer o teste.</p>}
      </details>
    </>
  );
}

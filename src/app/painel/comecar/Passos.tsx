'use client';
import { useActionState, useState } from 'react';
import { conferirChave, NOME_TIPO, pixCopiaECola, type TipoChave } from '@/lib/pix';
import Copiar from '@/components/Copiar';
import { salvarNegocio, salvarPix, type Estado } from './acoes';

const PROFISSOES = ['Eletricista', 'Encanador', 'Pintor', 'Pedreiro', 'Diarista', 'Montador de móveis', 'Técnico de ar-condicionado', 'Manicure', 'Jardineiro'];

export function Negocio({ inicial }: { inicial: { nome: string; prof: string; whats: string; cidade: string } }) {
  const [e, acao, salvando] = useActionState<Estado, FormData>(salvarNegocio, {});
  const v = { ...inicial, ...e.valores };
  const [prof, setProf] = useState(v.prof);
  return (
    <form action={acao} className="com-form">
      <label htmlFor="nome">Seu nome ou o da empresa</label>
      <input id="nome" name="nome" defaultValue={v.nome} required autoComplete="organization" aria-invalid={e.erro ? true : undefined} aria-describedby={e.erro ? 'erro-com' : 'dica-nome'} />
      <p className="note" id="dica-nome" style={{ marginTop: 4 }}>Aparece no topo do orçamento.</p>
      <label htmlFor="prof">O que você faz</label>
      <input id="prof" name="prof" value={prof} onChange={(x) => setProf(x.target.value)} placeholder="Ex.: Eletricista" />
      <div className="chips com-chips" role="group" aria-label="Sugestões de profissão">
        {PROFISSOES.map((p) => <button type="button" key={p} aria-pressed={prof === p} onClick={() => setProf(p)}>{p}</button>)}
      </div>
      <div className="two">
        <div><label htmlFor="whats">Seu WhatsApp</label><input id="whats" name="whats" defaultValue={v.whats} inputMode="tel" placeholder="(11) 98765-4321" autoComplete="tel" /></div>
        <div><label htmlFor="cidade">Cidade</label><input id="cidade" name="cidade" defaultValue={v.cidade} placeholder="São Paulo, SP" autoComplete="address-level2" /></div>
      </div>
      {e.erro && <p className="erro" role="alert" id="erro-com">{e.erro}</p>}
      <div className="com-barra"><button className="pri grande" disabled={salvando}>{salvando ? 'Salvando…' : 'Continuar'}</button><small>Depois: onde você recebe o Pix</small></div>
    </form>
  );
}

const EXEMPLO: Record<TipoChave, string> = { cel: '(11) 98765-4321', doc: '000.000.000-00', email: 'voce@email.com', evp: '1234abcd-12ab-34cd-56ef-1234567890ab' };
const OK: Record<TipoChave, string> = { cel: 'Celular válido', doc: 'CPF ou CNPJ válido', email: 'Chave de e-mail válida', evp: 'Chave aleatória válida' };

export function Pix({ inicial, cidade }: { inicial: { pix_tipo: string; pix_chave: string; pix_nome: string }; cidade: string }) {
  const [e, acao, salvando] = useActionState<Estado, FormData>(salvarPix, {});
  const v = { ...inicial, ...e.valores };
  const [tipo, setTipo] = useState<TipoChave>((v.pix_tipo in NOME_TIPO ? v.pix_tipo : 'cel') as TipoChave);
  const [chave, setChave] = useState(v.pix_chave);
  const [nome, setNome] = useState(v.pix_nome);
  const [tocou, setTocou] = useState(!!v.pix_chave);
  const c = conferirChave(tipo, chave);
  const valida = c.ok && !!c.chave;
  const erro = e.erro && !(e.valores?.pix_chave === chave && e.valores?.pix_tipo === tipo) ? '' : e.erro;
  const msg = !chave.trim() ? '' : c.ok ? '' : tocou ? c.erro : '';
  const teste = valida ? pixCopiaECola({ chave: c.chave, nome: nome || 'Recebedor', cidade, valor: 1, txid: 'TESTEFECHOU' }) : '';
  return (
    <form action={acao} className="com-form">
      <fieldset className="tipos">
        <legend>Tipo de chave</legend>
        {(Object.keys(NOME_TIPO) as TipoChave[]).map((t) => (
          <label key={t}><input type="radio" name="pix_tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} /><span>{NOME_TIPO[t]}</span></label>
        ))}
      </fieldset>
      <label htmlFor="pix_chave">Chave Pix</label>
      <input id="pix_chave" name="pix_chave" value={chave} onChange={(x) => setChave(x.target.value)} onBlur={() => setTocou(true)} placeholder={EXEMPLO[tipo]} autoComplete="off" maxLength={100}
        inputMode={tipo === 'email' ? 'email' : tipo === 'evp' ? 'text' : 'numeric'} aria-invalid={msg || erro ? true : undefined} aria-describedby="estado-chave" />
      <p id="estado-chave" className={valida ? 'com-ok' : msg || erro ? 'erro' : 'note'} role={msg || erro ? 'alert' : undefined} style={{ marginTop: 6 }}>
        {valida ? <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg> {OK[tipo]}</> : msg || erro || 'O cliente paga direto para esta chave.'}
      </p>
      <label htmlFor="pix_nome">Nome que aparece no banco</label>
      <input id="pix_nome" name="pix_nome" value={nome} onChange={(x) => setNome(x.target.value)} placeholder="Como está na sua conta" />
      <p className="note" style={{ marginTop: 4 }}>O cliente confere esse nome antes de pagar.</p>
      <details className="teste-pix">
        <summary><span><b>Teste com R$ 1,00</b><small>Pague para você mesmo e veja o nome que o cliente vai ver.</small></span><span className="btn">Testar</span></summary>
        {teste ? (
          <div>
            <ol className="passos3"><li><span>Toque em <b>Copiar Pix de teste</b></span></li><li><span>No app do banco, escolha <b>Pix copia e cola</b></span></li><li><span>Antes de confirmar, veja se o nome é o seu</span></li></ol>
            <Copiar texto={teste} rotulo="Copiar Pix de teste" feito="Copiado! Agora abra o app do banco" className="grande" />
          </div>
        ) : <p className="note">Digite uma chave válida para fazer o teste.</p>}
      </details>
      <div className="com-barra"><button className="pri grande" disabled={salvando}>{salvando ? 'Salvando…' : 'Continuar'}</button><small>Depois: seu primeiro orçamento, com um exemplo pronto</small></div>
    </form>
  );
}

'use client';
import { useActionState, useState } from 'react';
import CamposPix from '@/components/CamposPix';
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

export function Pix({ inicial, cidade }: { inicial: { pix_tipo: string; pix_chave: string; pix_nome: string }; cidade: string }) {
  const [e, acao, salvando] = useActionState<Estado, FormData>(salvarPix, {});
  const v = { ...inicial, ...e.valores };
  const erro = e.valores && e.erro ? e.erro : '';
  return (
    <form action={acao} className="com-form">
      <CamposPix inicial={v} cidade={cidade} erro={erro} key={JSON.stringify(e)} />
      <div className="com-barra"><button className="pri grande" disabled={salvando}>{salvando ? 'Salvando…' : 'Continuar'}</button><small>Depois: seu primeiro orçamento, com um exemplo pronto</small></div>
    </form>
  );
}

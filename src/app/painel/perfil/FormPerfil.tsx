'use client';
import { useActionState } from 'react';
import CamposPix from '@/components/CamposPix';
import { salvarPerfil, type EstadoPerfil } from '../acoes';

const CORES = [['#ffcc29', 'Amarelo'], ['#f26b1d', 'Laranja'], ['#d62828', 'Vermelho'], ['#1f5fbf', 'Azul'], ['#0e7c86', 'Petróleo'], ['#237a32', 'Verde'], ['#111111', 'Preto']];

export type Dados = { nome: string; prof: string; whats: string; cidade: string; pix_tipo: string; pix_chave: string; pix_nome: string; validade: string; cor: string };

export default function FormPerfil({ inicial, ok, novo, qrSalvo }: { inicial: Dados; ok: boolean; novo: boolean; qrSalvo?: { svg: string; tipo: string; chave: string } }) {
  const [e, acao, salvando] = useActionState<EstadoPerfil, FormData>(salvarPerfil, {});
  // Depois de um erro, o formulário volta com o que a pessoa tinha digitado.
  const v = (e.valores ?? inicial) as Dados;
  return (
    <form action={acao} key={JSON.stringify(v)} className="perfil">
      <h1>Meus dados</h1>
      <p className="sub">{novo ? 'Conta criada! Falta pouco: preencha sua chave Pix para o cliente conseguir pagar.' : 'Aparecem no topo de todo orçamento e geram o seu Pix.'}</p>
      {e.erro && <p className="erro" role="alert" id="erro-pix">Chave Pix: {e.erro} Nada foi salvo.</p>}
      {ok && !e.erro && <p className="ok" role="status">Dados salvos.</p>}

      <section className="pf-sec" aria-labelledby="pf-negocio">
        <h2 id="pf-negocio">Seu negócio</h2>
        <label htmlFor="nome">Seu nome ou empresa</label><input id="nome" name="nome" defaultValue={v.nome} required autoComplete="organization" />
        <label htmlFor="prof">O que você faz</label><input id="prof" name="prof" defaultValue={v.prof} placeholder="Eletricista" />
        <div className="two">
          <div><label htmlFor="whats">Seu WhatsApp</label><input id="whats" name="whats" defaultValue={v.whats} inputMode="tel" autoComplete="tel" placeholder="(11) 98765-4321" /></div>
          <div><label htmlFor="cidade">Cidade</label><input id="cidade" name="cidade" defaultValue={v.cidade} placeholder="São Paulo, SP" autoComplete="address-level2" /></div>
        </div>
      </section>

      <section className="pf-sec" aria-labelledby="pf-pix">
        <h2 id="pf-pix">Onde você recebe o Pix</h2>
        <CamposPix inicial={v} cidade={v.cidade} erro={e.erro} qrSalvo={qrSalvo} />
      </section>

      <section className="pf-sec" aria-labelledby="pf-orc">
        <h2 id="pf-orc">Seus orçamentos</h2>
        <label htmlFor="validade">Vale por quantos dias</label>
        <input id="validade" name="validade" defaultValue={v.validade} inputMode="numeric" className="curto" aria-describedby="dica-validade" />
        <p className="note" id="dica-validade" style={{ marginTop: 4 }}>Depois disso o orçamento aparece como vencido.</p>
        <fieldset className="cores">
          <legend>Cor do orçamento</legend>
          {CORES.map(([c, n]) => (
            <label key={c} title={n}><input type="radio" name="cor" value={c} defaultChecked={v.cor === c} /><span style={{ background: c }} /><small>{n}</small></label>
          ))}
        </fieldset>
      </section>

      <div className="pf-barra"><button className="pri grande" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button></div>
    </form>
  );
}

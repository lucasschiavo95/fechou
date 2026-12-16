'use client';
import { useActionState } from 'react';
import { salvarPerfil, type EstadoPerfil } from '../acoes';

const CORES = [['#ffcc29', 'Amarelo'], ['#f26b1d', 'Laranja'], ['#d62828', 'Vermelho'], ['#1f5fbf', 'Azul'], ['#0e7c86', 'Petróleo'], ['#2f8a3b', 'Verde'], ['#111111', 'Preto']];

export type Dados = { nome: string; prof: string; whats: string; cidade: string; pix_tipo: string; pix_chave: string; pix_nome: string; validade: string; cor: string };

export default function FormPerfil({ inicial, ok, novo }: { inicial: Dados; ok: boolean; novo: boolean }) {
  const [e, acao, salvando] = useActionState<EstadoPerfil, FormData>(salvarPerfil, {});
  // Depois de um erro, o formulário volta com o que a pessoa tinha digitado.
  const v = (e.valores ?? inicial) as Dados;
  const erroPix = !!e.erro;
  return (
    <form action={acao} key={JSON.stringify(v)} style={{ maxWidth: 720 }}>
      <h1>Meus dados</h1>
      <p className="sub">{novo ? 'Conta criada! Falta pouco: preencha sua chave Pix para o cliente conseguir pagar.' : 'Aparecem no topo de todo orçamento e geram o seu Pix.'}</p>
      <div className="two">
        <div><label htmlFor="nome">Seu nome ou empresa</label><input id="nome" name="nome" defaultValue={v.nome} required /></div>
        <div><label htmlFor="prof">Profissão</label><input id="prof" name="prof" defaultValue={v.prof} placeholder="Eletricista" /></div>
        <div><label htmlFor="whats">Seu WhatsApp</label><input id="whats" name="whats" defaultValue={v.whats} inputMode="tel" placeholder="(11) 98765-4321" /></div>
        <div><label htmlFor="cidade">Cidade</label><input id="cidade" name="cidade" defaultValue={v.cidade} /></div>
        <div><label htmlFor="pix_tipo">Tipo da chave Pix</label>
          <select id="pix_tipo" name="pix_tipo" defaultValue={v.pix_tipo}><option value="cel">Celular</option><option value="doc">CPF ou CNPJ</option><option value="email">E-mail</option><option value="evp">Chave aleatória</option></select></div>
        <div>
          <label htmlFor="pix_chave">Chave Pix</label>
          <input id="pix_chave" name="pix_chave" defaultValue={v.pix_chave} autoComplete="off" maxLength={100} aria-invalid={erroPix || undefined} aria-describedby={erroPix ? 'erro-pix' : undefined} />
        </div>
        <div><label htmlFor="pix_nome">Nome de quem recebe o Pix</label><input id="pix_nome" name="pix_nome" defaultValue={v.pix_nome} placeholder="Como está no banco" /></div>
        <div><label htmlFor="validade">Validade padrão (dias)</label><input id="validade" name="validade" defaultValue={v.validade} inputMode="numeric" /></div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: '14px 0 0' }}>
        <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Cor do orçamento</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {CORES.map(([c, n]) => (
            <label key={c} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, fontWeight: 400, minHeight: 44 }}>
              <input type="radio" name="cor" value={c} defaultChecked={v.cor === c} style={{ width: 20, minHeight: 20 }} />
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: c, border: '1px solid var(--line)' }} />{n}
            </label>
          ))}
        </div>
      </fieldset>
      {e.erro && <p className="erro" role="alert" id="erro-pix">Chave Pix: {e.erro} Nada foi salvo.</p>}
      {ok && !e.erro && <p className="ok" role="status">Dados salvos.</p>}
      <div className="acts"><button className="pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button></div>
    </form>
  );
}

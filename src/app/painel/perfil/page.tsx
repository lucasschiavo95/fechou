import { exigirUsuario } from '@/lib/auth';
import { salvarPerfil } from '../acoes';

export const metadata = { title: 'Meus dados · Fechou' };

const CORES = [['#ffcc29', 'Amarelo'], ['#f26b1d', 'Laranja'], ['#d62828', 'Vermelho'], ['#1f5fbf', 'Azul'], ['#0e7c86', 'Petróleo'], ['#2f8a3b', 'Verde'], ['#111111', 'Preto']];

export default async function Perfil({ searchParams }: { searchParams: Promise<{ ok?: string; novo?: string }> }) {
  const u = await exigirUsuario();
  const { ok, novo } = await searchParams;
  return (
    <form action={salvarPerfil} style={{ maxWidth: 720 }}>
      <h1>Meus dados</h1>
      <p className="sub">{novo ? 'Conta criada! Falta pouco: preencha sua chave Pix para o cliente conseguir pagar.' : 'Aparecem no topo de todo orçamento e geram o seu Pix.'}</p>
      <div className="two">
        <div><label htmlFor="nome">Seu nome ou empresa</label><input id="nome" name="nome" defaultValue={u.nome} required /></div>
        <div><label htmlFor="prof">Profissão</label><input id="prof" name="prof" defaultValue={u.prof} placeholder="Eletricista" /></div>
        <div><label htmlFor="whats">Seu WhatsApp</label><input id="whats" name="whats" defaultValue={u.whats} inputMode="tel" placeholder="(11) 98765-4321" /></div>
        <div><label htmlFor="cidade">Cidade</label><input id="cidade" name="cidade" defaultValue={u.cidade} /></div>
        <div><label htmlFor="pix_tipo">Tipo da chave Pix</label>
          <select id="pix_tipo" name="pix_tipo" defaultValue={u.pix_tipo}><option value="cel">Celular</option><option value="doc">CPF ou CNPJ</option><option value="email">E-mail</option><option value="evp">Chave aleatória</option></select></div>
        <div><label htmlFor="pix_chave">Chave Pix</label><input id="pix_chave" name="pix_chave" defaultValue={u.pix_chave} autoComplete="off" /></div>
        <div><label htmlFor="pix_nome">Nome de quem recebe o Pix</label><input id="pix_nome" name="pix_nome" defaultValue={u.pix_nome} placeholder="Como está no banco" /></div>
        <div><label htmlFor="validade">Validade padrão (dias)</label><input id="validade" name="validade" defaultValue={u.validade} inputMode="numeric" /></div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: '14px 0 0' }}>
        <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Cor do orçamento</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {CORES.map(([c, n]) => (
            <label key={c} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, fontWeight: 400, minHeight: 44 }}>
              <input type="radio" name="cor" value={c} defaultChecked={u.cor === c} style={{ width: 20, minHeight: 20 }} />
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: c, border: '1px solid var(--line)' }} />{n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="note">O Pix segue o padrão do Banco Central e o dinheiro vai direto para a sua conta. Faça um Pix de teste antes de usar com clientes.</p>
      {ok && <p className="ok" role="status">Dados salvos.</p>}
      <div className="acts"><button className="pri">Salvar</button></div>
    </form>
  );
}

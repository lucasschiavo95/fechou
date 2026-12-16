'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ler, num2 } from '@/lib/numeros';
import type { Servico } from '@/lib/servicos';
import { apagarServico, salvarServico, usarExemplos } from './acoes';

function Linha({ s }: { s: Servico }) {
  const router = useRouter();
  const [nome, setNome] = useState(s.nome);
  const [preco, setPreco] = useState(num2(s.preco));
  const [erro, setErro] = useState('');
  const [ocupado, iniciar] = useTransition();
  const mudou = nome !== s.nome || ler(preco) !== s.preco;
  const salvar = () =>
    iniciar(async () => {
      const r = await salvarServico(s.id, nome, ler(preco));
      setErro(r.erro ?? '');
      if (r.ok) router.refresh();
    });
  return (
    <li className="srv">
      <form className="srvl" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <input aria-label="Nome do serviço" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
        <input aria-label={`Preço de ${s.nome} (R$)`} inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" />
        {mudou ? (
          <button className="pri" disabled={ocupado} aria-label={`Salvar ${nome}`}>Salvar</button>
        ) : (
          <button type="button" className="x" disabled={ocupado} aria-label={`Apagar ${s.nome}`} title="Apagar" onClick={() => iniciar(async () => { await apagarServico(s.id); router.refresh(); })}>×</button>
        )}
      </form>
      {s.usos > 0 && <small>Usado em {s.usos} {s.usos === 1 ? 'orçamento' : 'orçamentos'}</small>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </li>
  );
}

export default function Catalogo({ servicos, profissao }: { servicos: Servico[]; profissao: string }) {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [preco, setPreco] = useState('');
  const [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null);
  const [ocupado, iniciar] = useTransition();

  const adicionar = () =>
    iniciar(async () => {
      const r = await salvarServico(null, nome, ler(preco));
      if (r.erro) return setMsg({ t: r.erro, erro: true });
      setMsg({ t: `${nome.trim()} adicionado.` });
      setNome('');
      setPreco('');
      router.refresh();
      document.getElementById('novo-nome')?.focus();
    });

  const exemplos = () =>
    iniciar(async () => {
      const r = await usarExemplos();
      setMsg({ t: r.n ? `${r.n} serviços de exemplo adicionados. Ajuste os preços para os seus.` : 'Os serviços de exemplo já estavam na sua lista.' });
      router.refresh();
    });

  return (
    <>
      <form className="card" style={{ marginTop: 18 }} onSubmit={(e) => { e.preventDefault(); adicionar(); }}>
        <h2 style={{ fontSize: 18 }}>Novo serviço</h2>
        <div className="srvn" style={{ marginTop: 8 }}>
          <div><label htmlFor="novo-nome">Nome</label><input id="novo-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: troca de tomada" maxLength={120} required /></div>
          <div><label htmlFor="novo-preco">Preço (R$)</label><input id="novo-preco" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" /></div>
          <div><button className="pri" disabled={ocupado}>Adicionar</button></div>
        </div>
      </form>
      <p role="status" className={msg?.erro ? 'erro' : 'ok'} style={{ minHeight: 26 }}>{msg?.t}</p>

      {servicos.length === 0 ? (
        <div className="passo" style={{ marginTop: 8 }}>
          <h2>Comece com uma lista pronta</h2>
          <p className="note">Uma lista de exemplo{profissao ? ` para ${profissao.toLowerCase()}` : ''}, com preços de partida. Depois é só ajustar os valores ou apagar o que não usa.</p>
          <div className="acts"><button onClick={exemplos} disabled={ocupado}>Usar lista de exemplo</button></div>
        </div>
      ) : (
        <>
          <h2 style={{ fontSize: 18, marginTop: 8 }}>Seus serviços ({servicos.length})</h2>
          <p className="note" style={{ marginTop: 2 }}>Os mais usados aparecem primeiro no orçamento. Para mudar um nome ou preço, edite e toque em Salvar.</p>
          <ul className="srvs">{servicos.map((s) => <Linha key={`${s.id}-${s.nome}-${s.preco}`} s={s} />)}</ul>
        </>
      )}
    </>
  );
}

'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { dinheiro } from '@/lib/format';
import { ler, num2 } from '@/lib/numeros';
import { totais, valorSinal } from '@/lib/orc';
import { salvarOrcamento, type DadosOrcamento } from '../../acoes';
import { guardarItens } from '../../servicos/acoes';
import { servicosDoDia } from '../../agenda/acoes';

export type ItemCatalogo = { nome: string; preco: number };

type Linha = { d: string; q: string; v: string };

export default function Editor({ id, inicial, catalogo }: { id: string | null; inicial: DadosOrcamento; catalogo: ItemCatalogo[] }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [linhas, setLinhas] = useState<Linha[]>(
    (inicial.itens.length ? inicial.itens : [{ d: '', q: 1, v: 0 }]).map((i) => ({ d: i.d, q: String(i.q), v: num2(i.v) })),
  );
  const [desc, setDesc] = useState(num2(inicial.desconto));
  const [msg, setMsg] = useState('');
  const [mudou, setMudou] = useState(false);
  const [salvando, start] = useTransition();
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardado, setGuardado] = useState('');
  const [mesmoDia, setMesmoDia] = useState<{ hora: string; cliente: string; numero: number }[]>([]);
  const diaMarcado = /^\d{4}-\d{2}-\d{2}T/.test(d.agenda) ? d.agenda.slice(0, 10) : '';
  useEffect(() => {
    if (!diaMarcado) { setMesmoDia([]); return; }
    let vale = true;
    servicosDoDia(diaMarcado, id).then((r) => { if (vale) setMesmoDia(r); }, () => {});
    return () => { vale = false; };
  }, [diaMarcado, id]);
  const [guardando, guardar] = useTransition();

  const itens = linhas.map((l) => ({ d: l.d, q: ler(l.q), v: ler(l.v) }));
  const atual = { ...d, itens, desconto: ler(desc) };
  const { total } = totais(atual);
  const sinal = valorSinal(atual);

  const set = (k: keyof DadosOrcamento, v: string | number) => { setD((x) => ({ ...x, [k]: v })); setMudou(true); };
  const setLinha = (i: number, k: keyof Linha, v: string) => { setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l))); setMudou(true); };

  const chave = (t: string) => t.trim().toLowerCase();
  const noCatalogo = new Set(catalogo.map((c) => chave(c.nome)));
  const novos = itens.filter((i) => i.d.trim() && !noCatalogo.has(chave(i.d)));
  const filtro = chave(busca);
  const visiveis = filtro ? catalogo.filter((c) => chave(c.nome).includes(filtro)) : catalogo;

  // Um toque: se o item já está no orçamento, soma 1 na quantidade; se não, entra no lugar da linha vazia ou no fim.
  function adicionar(c: ItemCatalogo) {
    setLinhas((ls) => {
      const j = ls.findIndex((l) => chave(l.d) === chave(c.nome));
      if (j >= 0) return ls.map((l, k) => (k === j ? { ...l, q: String(ler(l.q) + 1) } : l));
      const nova = { d: c.nome, q: '1', v: num2(c.preco) };
      const ultima = ls[ls.length - 1];
      return ultima && !ultima.d.trim() && !ler(ultima.v) ? [...ls.slice(0, -1), nova] : [...ls, nova];
    });
    setMudou(true);
    setAviso(`${c.nome} adicionado.`);
  }

  function guardarNovos() {
    guardar(async () => {
      const r = await guardarItens(novos.map((i) => ({ d: i.d, v: i.v })));
      setGuardado(r.n ? (r.n === 1 ? '1 serviço guardado na sua lista.' : `${r.n} serviços guardados na sua lista.`) : 'Esses itens já estavam na sua lista.');
      router.refresh();
    });
  }

  function salvar() {
    setMsg('');
    start(async () => {
      try {
        const r = await salvarOrcamento(id, atual);
        setMudou(false);
        if (!id) router.replace(`/painel/orcamento/${r.id}?criado=1`);
        else router.replace(`/painel/orcamento/${id}?salvo=1`);
      } catch {
        setMsg('Não consegui salvar. Confira sua conexão e tente de novo.');
      }
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="two">
        <div><label htmlFor="cliente">Cliente</label><input id="cliente" value={d.cliente} onChange={(e) => set('cliente', e.target.value)} placeholder="Nome do cliente" autoComplete="off" /></div>
        <div><label htmlFor="tel">WhatsApp do cliente</label><input id="tel" value={d.tel} onChange={(e) => set('tel', e.target.value)} inputMode="tel" placeholder="(11) 98765-4321" /></div>
      </div>
      <div className="cat">
        {catalogo.length ? (
          <>
            <p id="cat-t">Seus serviços: toque para adicionar</p>
            {catalogo.length > 12 && <input aria-label="Buscar nos seus serviços" placeholder="Buscar nos seus serviços" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ marginBottom: 8 }} />}
            <div className="chips" role="group" aria-labelledby="cat-t">
              {visiveis.map((c) => (
                <button type="button" key={c.nome} onClick={() => adicionar(c)}>+ {c.nome}{c.preco ? <> · <b>{dinheiro(c.preco)}</b></> : null}</button>
              ))}
              {!visiveis.length && <span className="note" style={{ margin: 0 }}>Nenhum serviço com “{busca}”.</span>}
            </div>
          </>
        ) : (
          <p>Dica: cadastre seus serviços de sempre em <Link href="/painel/servicos">Serviços</Link> e adicione aqui com um toque.</p>
        )}
        <p className="sr-only" role="status" aria-live="polite">{aviso}</p>
      </div>
      <div className="ih"><span>Serviço ou material</span><span>Qtd.</span><span>Valor un. (R$)</span><span></span></div>
      {linhas.map((l, i) => (
        <div className="item" key={i}>
          <input aria-label={`Descrição do item ${i + 1}`} value={l.d} onChange={(e) => setLinha(i, 'd', e.target.value)} placeholder="Ex.: troca de tomada" />
          <input aria-label="Quantidade" inputMode="decimal" value={l.q} onChange={(e) => setLinha(i, 'q', e.target.value)} />
          <input aria-label="Valor unitário" inputMode="decimal" value={l.v} onChange={(e) => setLinha(i, 'v', e.target.value)} placeholder="0,00" />
          <button type="button" className="x" aria-label={`Remover item ${i + 1}`} onClick={() => { setLinhas((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [{ d: '', q: '1', v: '' }])); setMudou(true); }}>×</button>
        </div>
      ))}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 20px' }}>
        <button type="button" className="link" onClick={() => { setLinhas((ls) => [...ls, { d: '', q: '1', v: '' }]); setMudou(true); }}>+ Adicionar item</button>
        {novos.length > 0 && (
          <button type="button" className="link" onClick={guardarNovos} disabled={guardando}>
            {guardando ? 'Guardando…' : novos.length === 1 ? 'Guardar “' + novos[0].d.trim().slice(0, 30) + '” nos meus serviços' : `Guardar ${novos.length} itens novos nos meus serviços`}
          </button>
        )}
      </div>
      {guardado && <p className="ok" role="status" style={{ marginTop: 0 }}>{guardado}</p>}
      <div className="two">
        <div><label htmlFor="desconto">Desconto (R$)</label><input id="desconto" inputMode="decimal" value={desc} onChange={(e) => { setDesc(e.target.value); setMudou(true); }} placeholder="0,00" /></div>
        <div><label htmlFor="sinal">Sinal de entrada</label>
          <select id="sinal" value={d.sinal} onChange={(e) => set('sinal', Number(e.target.value))}>
            <option value={0}>Sem sinal</option><option value={20}>20% adiantado</option><option value={30}>30% adiantado</option><option value={40}>40% adiantado</option><option value={50}>50% adiantado</option><option value={100}>Tudo adiantado</option>
          </select></div>
        <div><label htmlFor="agenda">Data do serviço</label><input id="agenda" type="datetime-local" value={d.agenda} onChange={(e) => set('agenda', e.target.value)} aria-describedby={mesmoDia.length ? 'choque' : undefined} />
          {mesmoDia.length > 0 && <p className="choque" id="choque" role="status">Nesse dia você já tem: {mesmoDia.map((s) => `${s.hora} ${s.cliente} (nº ${String(s.numero).padStart(4, '0')})`).join('; ')}.</p>}</div>
        <div><label htmlFor="validade">Validade (dias)</label><input id="validade" inputMode="numeric" value={d.validade} onChange={(e) => set('validade', parseInt(e.target.value.replace(/\D/g, '')) || 0)} /></div>
      </div>
      <label htmlFor="endereco">Endereço do serviço</label>
      <input id="endereco" value={d.endereco} onChange={(e) => set('endereco', e.target.value)} placeholder="Rua, número, bairro" autoComplete="street-address" />
      <label htmlFor="obs">Observações</label>
      <textarea id="obs" value={d.obs} onChange={(e) => set('obs', e.target.value)} placeholder="Ex.: material incluso, garantia de 90 dias" />
      <div className="tot"><span>Total{d.sinal ? ` · sinal de ${d.sinal}%: ${dinheiro(sinal)}` : ''}</span><b>{dinheiro(total)}</b></div>
      <div className="acts">
        <button className="pri" disabled={salvando}>{salvando ? 'Salvando…' : id ? 'Salvar alterações' : 'Salvar e gerar link'}</button>
        {mudou && id && <span className="note" style={{ margin: 0 }}>Alterações não salvas: o cliente ainda vê a versão anterior.</span>}
      </div>
      {msg && <p className={msg === 'Salvo.' ? 'ok' : 'erro'} role="status">{msg}</p>}
    </form>
  );
}

'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { agendaTexto, dinheiro } from '@/lib/format';
import { ler, num2 } from '@/lib/numeros';
import { totais, valorSinal } from '@/lib/orc';
import { salvarOrcamento, type DadosOrcamento } from '../../acoes';
import { guardarItens } from '../../servicos/acoes';
import { servicosDoDia } from '../../agenda/acoes';

export type ItemCatalogo = { nome: string; preco: number };

type Linha = { d: string; q: string; v: string };

// Quantidade sem casas desnecessárias: 2, 1,5.
const qtd = (n: number) => (Number.isInteger(n) ? String(n) : num2(n).replace(/,?0+$/, ''));

type Contatos = { select: (p: string[], o?: { multiple?: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> };

export default function Editor({ id, inicial, catalogo }: { id: string | null; inicial: DadosOrcamento; catalogo: ItemCatalogo[] }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [linhas, setLinhas] = useState<Linha[]>(
    (inicial.itens.length ? inicial.itens : [{ d: '', q: 1, v: 0 }]).map((i) => ({ d: i.d, q: qtd(Number(i.q) || 1), v: i.v ? num2(i.v) : '' })),
  );
  const [desc, setDesc] = useState(inicial.desconto ? num2(inicial.desconto) : '');
  const [msg, setMsg] = useState('');
  const [mudou, setMudou] = useState(false);
  const [salvando, start] = useTransition();
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardado, setGuardado] = useState('');
  const [temContatos, setTemContatos] = useState(false);
  const [focar, setFocar] = useState(-1);
  const lista = useRef<HTMLDivElement>(null);
  const [mesmoDia, setMesmoDia] = useState<{ hora: string; cliente: string; numero: number }[]>([]);
  const diaMarcado = /^\d{4}-\d{2}-\d{2}T/.test(d.agenda) ? d.agenda.slice(0, 10) : '';
  useEffect(() => {
    if (!diaMarcado) { setMesmoDia([]); return; }
    let vale = true;
    servicosDoDia(diaMarcado, id).then((r) => { if (vale) setMesmoDia(r); }, () => {});
    return () => { vale = false; };
  }, [diaMarcado, id]);
  useEffect(() => { setTemContatos('contacts' in navigator && 'ContactsManager' in window); }, []);
  // Depois de "+ Outro item", o cursor vai direto para a descrição do item novo.
  useEffect(() => {
    if (focar < 0) return;
    lista.current?.querySelectorAll<HTMLInputElement>('.item-d')[focar]?.focus();
    setFocar(-1);
  }, [focar]);
  const [guardando, guardar] = useTransition();

  const itens = linhas.map((l) => ({ d: l.d, q: ler(l.q), v: ler(l.v) }));
  const atual = { ...d, itens, desconto: ler(desc) };
  const { total } = totais(atual);
  const sinal = valorSinal(atual);

  const set = (k: keyof DadosOrcamento, v: string | number) => { setD((x) => ({ ...x, [k]: v })); setMudou(true); };
  const setLinha = (i: number, k: keyof Linha, v: string) => { setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l))); setMudou(true); };
  const passo = (i: number, n: number) => { setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, q: qtd(Math.max(1, Math.round((ler(l.q) || 0) + n))) } : l))); setMudou(true); };
  const tirar = (i: number) => {
    setLinhas((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [{ d: '', q: '1', v: '' }]));
    setMudou(true);
    setAviso(`Item ${i + 1} retirado.`);
  };

  const chave = (t: string) => t.trim().toLowerCase();
  const noCatalogo = new Set(catalogo.map((c) => chave(c.nome)));
  const novos = itens.filter((i) => i.d.trim() && !noCatalogo.has(chave(i.d)));
  const filtro = chave(busca);
  const visiveis = filtro ? catalogo.filter((c) => chave(c.nome).includes(filtro)) : catalogo;

  // Um toque: se o item já está no orçamento, soma 1 na quantidade; se não, entra no lugar da linha vazia ou no fim.
  function adicionar(c: ItemCatalogo) {
    let n = 1;
    setLinhas((ls) => {
      const j = ls.findIndex((l) => chave(l.d) === chave(c.nome));
      if (j >= 0) { n = ler(ls[j].q) + 1; return ls.map((l, k) => (k === j ? { ...l, q: qtd(n) } : l)); }
      const nova = { d: c.nome, q: '1', v: num2(c.preco) };
      const ultima = ls[ls.length - 1];
      return ultima && !ultima.d.trim() && !ler(ultima.v) ? [...ls.slice(0, -1), nova] : [...ls, nova];
    });
    setMudou(true);
    setAviso(n > 1 ? `${c.nome}: ${n}.` : `${c.nome} adicionado.`);
  }

  async function escolherContato() {
    try {
      const [c] = await (navigator as unknown as { contacts: Contatos }).contacts.select(['name', 'tel'], { multiple: false });
      if (!c) return;
      if (c.name?.[0]) set('cliente', c.name[0]);
      if (c.tel?.[0]) set('tel', c.tel[0]);
    } catch { /* a pessoa fechou a lista */ }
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
        router.replace(id ? `/painel/orcamento/${id}?salvo=1` : `/painel/orcamento/${r.id}?criado=1`);
      } catch {
        setMsg('Não consegui salvar. Confira sua conexão e tente de novo.');
      }
    });
  }

  // O que já foi preenchido em "Mais detalhes", para ver sem abrir.
  const resumo = [
    d.sinal ? (d.sinal === 100 ? 'Tudo adiantado' : `Sinal ${d.sinal}%`) : '',
    d.agenda ? agendaTexto(d.agenda) : '',
    d.endereco.trim() ? d.endereco.trim() : '',
    ler(desc) ? `Desconto ${dinheiro(ler(desc))}` : '',
    d.validade ? `Vale ${d.validade} dias` : '',
    d.obs.trim() ? 'Com observações' : '',
  ].filter(Boolean);

  return (
    <form className="editor" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="two">
        <div>
          <label htmlFor="cliente">Cliente</label>
          <div className="com-botao">
            <input id="cliente" value={d.cliente} onChange={(e) => set('cliente', e.target.value)} placeholder="Nome do cliente" autoComplete="off" />
            {temContatos && <button type="button" onClick={escolherContato} aria-label="Escolher dos contatos"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></button>}
          </div>
        </div>
        <div><label htmlFor="tel">WhatsApp do cliente</label><input id="tel" value={d.tel} onChange={(e) => set('tel', e.target.value)} inputMode="tel" placeholder="(11) 98765-4321" /></div>
      </div>

      <div className="ed-itens">
        <div className="ed-h"><h2 id="t-itens">Itens</h2>{catalogo.length > 0 && <span>toque num serviço para adicionar</span>}</div>
        {catalogo.length ? (
          <>
            {catalogo.length > 12 && <input aria-label="Buscar nos seus serviços" placeholder="Buscar nos seus serviços" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ marginBottom: 8 }} />}
            <div className="cat chips" role="group" aria-label="Seus serviços">
              {visiveis.map((c) => (
                <button type="button" key={c.nome} onClick={() => adicionar(c)}>+ {c.nome}{c.preco ? <> <b>{dinheiro(c.preco).replace('R$', '').replace(/,00$/, '').trim()}</b></> : null}</button>
              ))}
              {!visiveis.length && <span className="note" style={{ margin: 0 }}>Nenhum serviço com “{busca}”.</span>}
            </div>
          </>
        ) : (
          <p className="note" style={{ marginTop: 0 }}>Dica: cadastre seus serviços de sempre em <Link href="/painel/servicos">Serviços</Link> e adicione aqui com um toque.</p>
        )}
        <p className="sr-only" role="status" aria-live="polite">{aviso}</p>

        <div className="ed-lista" ref={lista} role="list" aria-labelledby="t-itens">
          {linhas.map((l, i) => {
            const sub = ler(l.q) * ler(l.v);
            return (
              <div className="item" role="listitem" key={i}>
                <div className="item-l1">
                  <input className="item-d" aria-label={`Descrição do item ${i + 1}`} value={l.d} onChange={(e) => setLinha(i, 'd', e.target.value)} placeholder="Ex.: troca de tomada" />
                  <button type="button" className="x" aria-label={`Tirar o item ${i + 1}${l.d ? ` (${l.d})` : ''}`} onClick={() => tirar(i)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </div>
                <div className="item-l2">
                  <div className="ed-qtd">
                    <button type="button" aria-label={`Menos um no item ${i + 1}`} onClick={() => passo(i, -1)} disabled={ler(l.q) <= 1}>−</button>
                    <input aria-label={`Quantidade do item ${i + 1}`} inputMode="decimal" value={l.q} onChange={(e) => setLinha(i, 'q', e.target.value)} />
                    <button type="button" aria-label={`Mais um no item ${i + 1}`} onClick={() => passo(i, 1)}>+</button>
                  </div>
                  <span className="ed-vezes" aria-hidden="true">×</span>
                  <label className="ed-preco">
                    <input aria-label={`Valor unitário do item ${i + 1}`} inputMode="decimal" value={l.v} onChange={(e) => setLinha(i, 'v', e.target.value)} placeholder="0,00" />
                  </label>
                  <b className="ed-sub" aria-label={`Subtotal ${dinheiro(sub)}`}>{dinheiro(sub)}</b>
                </div>
              </div>
            );
          })}
        </div>
        <div className="ed-links">
          <button type="button" className="link" onClick={() => { setLinhas((ls) => [...ls, { d: '', q: '1', v: '' }]); setMudou(true); setFocar(linhas.length); }}>+ Outro item</button>
          {novos.length > 0 && (
            <button type="button" className="link" onClick={guardarNovos} disabled={guardando}>
              {guardando ? 'Guardando…' : novos.length === 1 ? 'Guardar “' + novos[0].d.trim().slice(0, 30) + '” nos meus serviços' : `Guardar ${novos.length} itens novos nos meus serviços`}
            </button>
          )}
        </div>
        {guardado && <p className="ok" role="status" style={{ marginTop: 0 }}>{guardado}</p>}
      </div>

      <details className="ed-mais" open={mesmoDia.length > 0 || undefined}>
        <summary>
          <span className="ed-mais-t">Mais detalhes</span>
          <span className="ed-resumo">{resumo.length ? resumo.map((r) => <span key={r}>{r}</span>) : <span className="vazio">Sinal, data, endereço, desconto e observações</span>}</span>
        </summary>
        <div className="ed-mais-c">
          <div className="two">
            <div><label htmlFor="sinal">Sinal de entrada</label>
              <select id="sinal" value={d.sinal} onChange={(e) => set('sinal', Number(e.target.value))}>
                <option value={0}>Sem sinal</option><option value={20}>20% adiantado</option><option value={30}>30% adiantado</option><option value={40}>40% adiantado</option><option value={50}>50% adiantado</option><option value={100}>Tudo adiantado</option>
              </select></div>
            <div><label htmlFor="agenda">Data do serviço</label><input id="agenda" type="datetime-local" value={d.agenda} onChange={(e) => set('agenda', e.target.value)} aria-describedby={mesmoDia.length ? 'choque' : undefined} />
              {mesmoDia.length > 0 && <p className="choque" id="choque" role="status">Nesse dia você já tem: {mesmoDia.map((s) => `${s.hora} ${s.cliente} (nº ${String(s.numero).padStart(4, '0')})`).join('; ')}.</p>}</div>
          </div>
          <label htmlFor="endereco">Endereço do serviço</label>
          <input id="endereco" value={d.endereco} onChange={(e) => set('endereco', e.target.value)} placeholder="Rua, número, bairro" autoComplete="street-address" />
          <div className="two">
            <div><label htmlFor="desconto">Desconto (R$)</label><input id="desconto" inputMode="decimal" value={desc} onChange={(e) => { setDesc(e.target.value); setMudou(true); }} placeholder="0,00" /></div>
            <div><label htmlFor="validade">Vale por quantos dias</label><input id="validade" inputMode="numeric" value={d.validade} onChange={(e) => set('validade', parseInt(e.target.value.replace(/\D/g, '')) || 0)} /></div>
          </div>
          <label htmlFor="obs">Observações</label>
          <textarea id="obs" value={d.obs} onChange={(e) => set('obs', e.target.value)} placeholder="Ex.: material incluso, garantia de 90 dias" />
        </div>
      </details>

      {msg && <p className="erro" role="alert">{msg}</p>}
      <div className="ed-barra">
        <div className="ed-tot">
          <b>{dinheiro(total)}</b>
          <small>{sinal ? `sinal de ${dinheiro(sinal)}` : ler(desc) ? `com desconto de ${dinheiro(ler(desc))}` : 'total'}{mudou && id ? ' · não salvo' : ''}</small>
        </div>
        <button className="pri" disabled={salvando}>{salvando ? 'Salvando…' : id ? 'Salvar alterações' : 'Salvar e enviar'}</button>
      </div>
    </form>
  );
}

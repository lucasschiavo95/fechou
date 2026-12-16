'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { dinheiro } from '@/lib/format';
import { totais, valorSinal } from '@/lib/orc';
import { salvarOrcamento, type DadosOrcamento } from '../../acoes';

const num2 = (v: number) => (v ? Number(v).toFixed(2).replace('.', ',') : '');
const ler = (s: string) => {
  let t = String(s ?? '').trim().replace(/[^\d,.\-]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
};
type Linha = { d: string; q: string; v: string };

export default function Editor({ id, inicial }: { id: string | null; inicial: DadosOrcamento }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [linhas, setLinhas] = useState<Linha[]>(
    (inicial.itens.length ? inicial.itens : [{ d: '', q: 1, v: 0 }]).map((i) => ({ d: i.d, q: String(i.q), v: num2(i.v) })),
  );
  const [desc, setDesc] = useState(num2(inicial.desconto));
  const [msg, setMsg] = useState('');
  const [mudou, setMudou] = useState(false);
  const [salvando, start] = useTransition();

  const itens = linhas.map((l) => ({ d: l.d, q: ler(l.q), v: ler(l.v) }));
  const atual = { ...d, itens, desconto: ler(desc) };
  const { total } = totais(atual);
  const sinal = valorSinal(atual);

  const set = (k: keyof DadosOrcamento, v: string | number) => { setD((x) => ({ ...x, [k]: v })); setMudou(true); };
  const setLinha = (i: number, k: keyof Linha, v: string) => { setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l))); setMudou(true); };

  function salvar() {
    setMsg('');
    start(async () => {
      try {
        const r = await salvarOrcamento(id, atual);
        setMudou(false);
        if (!id) router.replace(`/painel/orcamento/${r.id}?criado=1`);
        else { setMsg('Salvo.'); router.refresh(); }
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
      <div className="ih"><span>Serviço ou material</span><span>Qtd.</span><span>Valor un. (R$)</span><span></span></div>
      {linhas.map((l, i) => (
        <div className="item" key={i}>
          <input aria-label={`Descrição do item ${i + 1}`} value={l.d} onChange={(e) => setLinha(i, 'd', e.target.value)} placeholder="Ex.: troca de tomada" />
          <input aria-label="Quantidade" inputMode="decimal" value={l.q} onChange={(e) => setLinha(i, 'q', e.target.value)} />
          <input aria-label="Valor unitário" inputMode="decimal" value={l.v} onChange={(e) => setLinha(i, 'v', e.target.value)} placeholder="0,00" />
          <button type="button" className="x" aria-label={`Remover item ${i + 1}`} onClick={() => { setLinhas((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [{ d: '', q: '1', v: '' }])); setMudou(true); }}>×</button>
        </div>
      ))}
      <button type="button" className="link" onClick={() => { setLinhas((ls) => [...ls, { d: '', q: '1', v: '' }]); setMudou(true); }}>+ Adicionar item</button>
      <div className="two">
        <div><label htmlFor="desconto">Desconto (R$)</label><input id="desconto" inputMode="decimal" value={desc} onChange={(e) => { setDesc(e.target.value); setMudou(true); }} placeholder="0,00" /></div>
        <div><label htmlFor="sinal">Sinal de entrada</label>
          <select id="sinal" value={d.sinal} onChange={(e) => set('sinal', Number(e.target.value))}>
            <option value={0}>Sem sinal</option><option value={20}>20% adiantado</option><option value={30}>30% adiantado</option><option value={40}>40% adiantado</option><option value={50}>50% adiantado</option><option value={100}>Tudo adiantado</option>
          </select></div>
        <div><label htmlFor="agenda">Data do serviço</label><input id="agenda" type="datetime-local" value={d.agenda} onChange={(e) => set('agenda', e.target.value)} /></div>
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

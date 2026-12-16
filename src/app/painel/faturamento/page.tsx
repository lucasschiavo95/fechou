import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { anosComMovimento, listarOrcamentos, orcamentosDoAno } from '@/lib/dados';
import { anoMes, MESES, resumoDoAno } from '@/lib/faturamento';
import { dinheiro } from '@/lib/format';
import { devido } from '@/lib/orc';
import Grafico from './Grafico';

export const metadata = { title: 'Faturamento · Fechou' };

const pct = (v: number) => `${Math.round(v * 100)}%`;

export default async function Faturamento({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const u = await exigirUsuario();
  const hoje = anoMes(new Date());
  const anos = await anosComMovimento(u.id);
  if (!anos.includes(hoje.ano)) anos.unshift(hoje.ano);
  const pedido = Number((await searchParams).ano);
  const ano = anos.includes(pedido) ? pedido : hoje.ano;
  const [orcs, todos, anterior] = await Promise.all([
    orcamentosDoAno(u.id, ano),
    listarOrcamentos(u.id),
    hoje.mes === 1 && ano === hoje.ano ? orcamentosDoAno(u.id, ano - 1) : Promise.resolve(null),
  ]);
  const r = resumoDoAno(orcs, ano);
  const aReceber = todos.filter((o) => o.status === 'aprovado').reduce((a, o) => a + devido(o), 0);
  const anoAtual = ano === hoje.ano;
  const mesRef = anoAtual ? hoje.mes : 12;
  const doMes = r.meses[mesRef - 1].recebido;
  const antes = mesRef > 1 ? r.meses[mesRef - 2].recebido : anterior ? resumoDoAno(anterior, ano - 1).meses[11].recebido : null;
  const comparacao =
    antes === null || antes === 0
      ? null
      : doMes >= antes
        ? `${pct(doMes / antes - 1)} a mais que ${MESES[(mesRef + 10) % 12]}`
        : `${pct(1 - doMes / antes)} a menos que ${MESES[(mesRef + 10) % 12]}`;
  const maior = r.meses.reduce((a, m, i) => (m.recebido > r.meses[a].recebido ? i : a), 0);
  const barras = r.meses.map((m, i) => ({
    rotulo: MESES[i].slice(0, 3),
    nome: `${MESES[i]} de ${ano}`,
    valor: m.recebido,
    pagamentos: m.pagamentos,
    futuro: m.futuro,
    destaque: i === mesRef - 1 || i === maior,
  }));
  const visiveis = r.meses.filter((m) => !m.futuro);

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'end' }}>
        <div>
          <p><Link href="/painel">← Meus orçamentos</Link></p>
          <h1 style={{ marginTop: 10 }}>Faturamento</h1>
          <p className="sub">O que você recebeu: os sinais na data em que foram marcados como recebidos e os pagamentos na data em que foram marcados como pagos.</p>
        </div>
        {anos.length > 1 && (
          <nav className="anos" aria-label="Ano">
            {anos.map((a) => <Link key={a} href={`/painel/faturamento?ano=${a}`} aria-current={a === ano ? 'page' : undefined}>{a}</Link>)}
          </nav>
        )}
      </div>

      <div className="figs">
        <div className="fig"><b>{dinheiro(doMes)}</b><span>recebido em {MESES[mesRef - 1]}{anoAtual ? '' : ` de ${ano}`}{comparacao ? ` · ${comparacao}` : ''}</span></div>
        <div className="fig"><b>{dinheiro(r.totalAno)}</b><span>recebido em {ano}</span></div>
        {anoAtual ? (
          <div className="fig"><b>{dinheiro(aReceber)}</b><span>a receber dos orçamentos aprovados</span></div>
        ) : (
          <div className="fig"><b>{r.pagamentos.length}</b><span>{r.pagamentos.length === 1 ? 'pagamento recebido' : 'pagamentos recebidos'} no ano</span></div>
        )}
      </div>

      {r.totalAno === 0 ? (
        <div className="passo">
          <h2>Nada recebido em {ano} ainda</h2>
          <p className="note">Quando você marcar um sinal como recebido ou um orçamento como pago, o valor aparece aqui, no mês em que você marcou.</p>
        </div>
      ) : (
        <section aria-labelledby="t-graf">
          <h2 id="t-graf" style={{ fontSize: 18 }}>Recebido por mês em {ano}</h2>
          <Grafico barras={barras} titulo={`Recebido por mês em ${ano}. Os valores de cada mês estão na tabela abaixo.`} />
        </section>
      )}

      <section aria-labelledby="t-tab" style={{ marginTop: 26 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="t-tab" style={{ fontSize: 18 }}>Mês a mês</h2>
          {r.pagamentos.length > 0 && <a className="btn" href={`/painel/faturamento/csv?ano=${ano}`} download>Baixar planilha de {ano} (CSV)</a>}
        </div>
        <div className="tabela">
          <table>
            <thead><tr><th scope="col">Mês</th><th scope="col">Recebido</th><th scope="col" aria-label="Pagamentos"><span className="longo">Pagamentos</span><span className="curto">Pagtos.</span></th><th scope="col" aria-label="Orçamentos feitos"><span className="longo">Orçamentos feitos</span><span className="curto">Feitos</span></th><th scope="col" aria-label="Aprovados"><span className="longo">Aprovados</span><span className="curto">Aprov.</span></th></tr></thead>
            <tbody>
              {visiveis.map((m) => (
                <tr key={m.mes}><th scope="row" style={{ fontWeight: 400 }}>{MESES[m.mes - 1]}</th><td>{dinheiro(m.recebido)}</td><td>{m.pagamentos}</td><td>{m.criados}</td><td>{m.aprovados}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td>Total</td><td>{dinheiro(r.totalAno)}</td><td>{r.pagamentos.length}</td><td>{visiveis.reduce((a, m) => a + m.criados, 0)}</td><td>{visiveis.reduce((a, m) => a + m.aprovados, 0)}</td></tr></tfoot>
          </table>
        </div>
        <p className="note">
          {r.taxaAprovacao !== null && <>{pct(r.taxaAprovacao)} dos {r.criadosNoAno} orçamentos feitos em {ano} foram aprovados. </>}
          {r.ticketMedio !== null && <>Valor médio dos orçamentos pagos: {dinheiro(r.ticketMedio)}. </>}
          Se você é MEI, o total recebido no ano ajuda na declaração anual; confira com seu contador o que deve entrar.
        </p>
      </section>
    </>
  );
}

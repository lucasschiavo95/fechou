import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { listarOrcamentos, origem } from '@/lib/dados';
import { agendaTexto, dataHora, data, dinheiro } from '@/lib/format';
import { devido, numero, STATUS, totais, valorSinal, vencido, type Orcamento } from '@/lib/orc';
import { anoMes, MESES, pagamentosDe } from '@/lib/faturamento';
import { conferirChave } from '@/lib/pix';
import { mensagemEnvio } from './mensagens';

export const metadata = { title: 'Meus orçamentos · Fechou' };

function situacao(o: Orcamento) {
  if (o.status === 'pago') return { t: `Pago em ${data(o.pago_em)}`, c: 'bom' };
  if (o.avisou_pagamento_em) return { t: `Cliente avisou que pagou (${dataHora(o.avisou_pagamento_em)}): confira`, c: 'alerta' };
  if (o.status === 'ajuste') return { t: 'Cliente pediu ajuste', c: 'alerta' };
  if (o.status === 'aprovado') return { t: `Aprovado em ${data(o.aprovado_em)}${Number(o.sinal) && !o.sinal_pago_em ? ` · aguarda sinal de ${dinheiro(valorSinal(o))}` : ''}`, c: 'bom' };
  if (o.status === 'recusado') return { t: 'Recusado', c: '' };
  if (vencido(o)) return { t: 'Validade vencida', c: '' };
  if (o.visto_em) return { t: `Cliente abriu o link em ${dataHora(o.visto_em)}`, c: '' };
  return { t: STATUS[o.status], c: '' };
}

export default async function Painel({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const u = await exigirUsuario();
  const { senha } = await searchParams;
  const pixOk = conferirChave(u.pix_tipo, u.pix_chave).ok;
  const [lista, base] = await Promise.all([listarOrcamentos(u.id), origem()]);
  const abertos = lista.filter((o) => o.status === 'aberto' || o.status === 'ajuste');
  const aprovados = lista.filter((o) => o.status === 'aprovado');
  const aReceber = aprovados.reduce((a, o) => a + devido(o), 0);
  const conferir = lista.filter((o) => o.avisou_pagamento_em && o.status !== 'pago').length;
  const hoje = anoMes(new Date());
  const recebidoMes = lista
    .flatMap(pagamentosDe)
    .filter((p) => { const m = anoMes(p.data); return m.ano === hoje.ano && m.mes === hoje.mes; })
    .reduce((a, p) => a + p.valor, 0);
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'end' }}>
        <div>
          <h1>Meus orçamentos</h1>
          <p className="sub">{!u.pix_chave ? <>Antes de enviar, <Link href="/painel/perfil">cadastre sua chave Pix</Link>.</> : pixOk ? 'Mande o link pelo WhatsApp: o cliente aprova e paga pelo celular.' : <>Sua chave Pix tem um problema e o cliente não consegue pagar. <Link href="/painel/perfil">Corrigir agora</Link>.</>}</p>
          {senha && <p className="ok" role="status">Senha nova salva.</p>}
        </div>
        <Link className="btn pri" href="/painel/orcamento/novo">Novo orçamento</Link>
      </div>
      <div className="figs">
        <div className="fig"><b>{dinheiro(aReceber)}</b><span>a receber dos aprovados</span></div>
        <div className="fig"><b>{abertos.length}</b><span>aguardando resposta do cliente</span></div>
        <div className="fig"><b>{conferir}</b><span>{conferir === 1 ? 'pagamento avisado para conferir' : 'pagamentos avisados para conferir'}</span></div>
        <Link className="fig fig-link" href="/painel/faturamento"><b>{dinheiro(recebidoMes)}</b><span>recebido em {MESES[hoje.mes - 1]} · ver faturamento por mês →</span></Link>
      </div>
      {!lista.length ? (
        <div className="empty"><b>Nenhum orçamento ainda</b>Crie o primeiro e mande o link para o cliente aprovar.<div className="acts" style={{ justifyContent: 'center' }}><Link className="btn pri" href="/painel/orcamento/novo">Criar orçamento</Link></div></div>
      ) : (
        lista.map((o) => {
          const s = situacao(o);
          const link = `${base}/o/${o.token}`;
          return (
            <div className="row" key={o.id}>
              <div>
                <b>{o.cliente || 'Cliente sem nome'}</b>
                <small>nº {numero(o.numero)} · {data(o.criado_em)}{o.agenda && o.status !== 'recusado' && o.status !== 'pago' ? ` · serviço ${agendaTexto(o.agenda)}` : ''}</small>
                <span className={`tag ${s.c}`}>{s.t}</span>
              </div>
              <span className="amt">{dinheiro(totais(o).total)}</span>
              <div className="ac">
                {o.status !== 'pago' && o.status !== 'recusado' && (() => {
                  const m = mensagemEnvio(o, u, link);
                  return <a className="btn wa" href={m.href}>{m.rotulo} no WhatsApp</a>;
                })()}
                <Link className="btn" href={`/painel/orcamento/${o.id}`}>Abrir</Link>
              </div>
            </div>
          );
        })
      )}
    </>
  );
}

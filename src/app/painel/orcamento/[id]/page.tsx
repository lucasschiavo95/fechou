import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exigirUsuario } from '@/lib/auth';
import { buscarOrcamento, eventos, origem } from '@/lib/dados';
import { agendaTexto, data, dataHora, dinheiro } from '@/lib/format';
import { devido, etapa, linkWhats, numero, primeiroNome, totais, valorSinal, type Status } from '@/lib/orc';
import Copiar from '@/components/Copiar';
import { BotaoAcao } from '@/components/Aviso';
import { documentos, NOME_DOC } from '@/lib/cobranca';
import { excluirOrcamento, marcarSinal, mudarStatus, novoLink } from '../../acoes';
import { mensagemEnvio } from '../../mensagens';
import { listarServicos } from '@/lib/servicos';
import Editor from './Editor';
import Confirmar from '../../agenda/Confirmar';
import { lerAgenda, mensagemConfirmar, porExtenso } from '@/lib/agenda';

export const metadata = { title: 'Orçamento · Fechou' };

const EVENTOS: Record<string, string> = {
  criado: 'Orçamento criado',
  editado: 'Você editou o orçamento',
  editado_reaprovar: 'Você editou depois da aprovação: o cliente precisa aprovar de novo',
  visto: 'Cliente abriu o link',
  aprovado: 'Cliente aprovou',
  ajuste: 'Cliente pediu uma mudança',
  avisou_pagamento: 'Cliente avisou que pagou',
  sinal_recebido: 'Você marcou o sinal como recebido',
  sinal_desfeito: 'Você desmarcou o sinal',
  novo_link: 'Você gerou um link novo (o antigo parou de funcionar)',
  confirmou: 'Você abriu a confirmação do serviço no WhatsApp',
};

const STATUS_EV: Record<string, string> = {
  pago: 'Você marcou como pago',
  aprovado: 'Você marcou como aprovado',
  recusado: 'Você marcou como recusado',
  aberto: 'Você reabriu o orçamento',
};

export default async function PaginaOrcamento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ criado?: string; salvo?: string }> }) {
  const u = await exigirUsuario();
  const { id } = await params;
  const { criado, salvo } = await searchParams;
  if (id === 'novo') {
    const catalogo = (await listarServicos(u.id)).map((s) => ({ nome: s.nome, preco: s.preco }));
    return (
      <>
        <div className="ed-topo"><Link href="/painel" aria-label="Voltar para o início">←</Link><h1>Novo orçamento</h1></div>
        {!u.pix_chave && <p className="tag alerta" style={{ marginTop: 12 }}>Sem chave Pix cadastrada, o link não mostra o Pix. <Link href="/painel/perfil">Cadastrar agora</Link></p>}
        <div className="ed-pag"><Editor id={null} catalogo={catalogo} inicial={{ cliente: '', tel: '', itens: [], desconto: 0, sinal: 0, validade: u.validade || 15, agenda: '', endereco: '', obs: '' }} /></div>
      </>
    );
  }
  const o = await buscarOrcamento(u.id, id);
  if (!o) notFound();
  const [evs, base] = await Promise.all([eventos(o.id), origem()]);
  const link = `${base}/o/${o.token}`;
  const atualizado = o.status === 'aberto' && !!o.visto_em && (evs[0]?.tipo || '').startsWith('editado');
  const m = mensagemEnvio(o, u, link, atualizado);
  const e = etapa(o);
  const { sub, total } = totais(o);
  const temSinal = Number(o.sinal) > 0;
  const nome = primeiroNome(o.cliente);
  const quem = nome || 'O cliente';
  const h = lerAgenda(o.agenda);
  const aprovado = o.status === 'aprovado' || o.status === 'pago';
  const avisou = !!o.avisou_pagamento_em && o.status !== 'pago';
  const pedido = o.status === 'ajuste' ? evs.find((ev) => ev.tipo === 'ajuste')?.texto : '';

  // O que fazer agora: uma frase e um botão principal, conforme a fase.
  let titulo: string;
  let dica = '';
  let principal: 'whats' | 'editar' | 'sinal' | 'pago' | 'nenhum' = 'whats';
  if (o.status === 'recusado') {
    titulo = `${quem} recusou`;
    dica = 'Se mudar de ideia, reabra o orçamento em Pagamento.';
    principal = 'nenhum';
  } else if (o.status === 'pago') {
    titulo = 'Tudo pago';
    dica = `Recebido em ${data(o.pago_em)}. Mande o recibo${nome ? ' para ' + nome : ''}.`;
  } else if (avisou) {
    titulo = `${quem} avisou que pagou`;
    dica = `Avisou em ${dataHora(o.avisou_pagamento_em)}. Confira no app do banco se entrou ${dinheiro(devido(o))}; só então marque como recebido.`;
    principal = e === 'sinal' ? 'sinal' : 'pago';
  } else if (o.status === 'ajuste') {
    titulo = `${quem} pediu uma mudança`;
    dica = 'Edite o orçamento e mande de novo. O cliente aprova a versão nova.';
    principal = 'editar';
  } else if (o.status === 'aprovado' && e === 'sinal') {
    titulo = 'Aprovado! Falta o sinal';
    dica = `Cobre o sinal de ${dinheiro(valorSinal(o))} para confirmar a data.`;
  } else if (o.status === 'aprovado') {
    titulo = `Falta receber ${dinheiro(devido(o))}`;
    dica = e === 'restante' ? `Sinal recebido em ${data(o.sinal_pago_em)}. Quando receber o resto, marque como pago.` : 'Quando receber, marque como pago.';
  } else if (atualizado) {
    titulo = nome ? `Mande a versão nova para ${nome}` : 'Mande a versão nova para o cliente';
    dica = 'O link é o mesmo. O cliente vê as mudanças e aprova de novo.';
  } else if (o.visto_em) {
    titulo = `${quem} abriu, mas não aprovou ainda`;
    dica = `Abriu em ${dataHora(o.visto_em)}. Se quiser, mande um lembrete.`;
  } else {
    titulo = nome ? `Agora mande para ${nome}` : 'Agora mande para o cliente';
    dica = 'O cliente abre o link, aprova e paga com Pix. Não precisa de conta.';
  }

  const passos = [
    { r: 'Criado', feito: true },
    { r: 'Abriu', feito: !!o.visto_em || aprovado },
    { r: 'Aprovou', feito: aprovado },
    ...(temSinal ? [{ r: 'Sinal', feito: !!o.sinal_pago_em || o.status === 'pago' }] : []),
    { r: 'Pago', feito: o.status === 'pago' },
  ];
  const atual = passos.findIndex((p) => !p.feito);

  const resumo = [dinheiro(total), temSinal ? `sinal de ${dinheiro(valorSinal(o))}` : '', h ? agendaTexto(o.agenda) : ''].filter(Boolean).join(' · ');
  const situacaoPag = o.status === 'pago' ? 'pago' : e === 'sinal' ? (avisou ? 'cliente avisou que pagou' : 'aguarda sinal') : e === 'restante' ? `falta ${dinheiro(devido(o))}` : `a receber ${dinheiro(devido(o))}`;
  const ultimo = evs[0];

  const avisouEm = o.avisou_pagamento_em ? new Date(o.avisou_pagamento_em).toISOString() : undefined;
  const botaoSinal = temSinal && o.status !== 'pago' && (o.sinal_pago_em ? (
    <form action={marcarSinal.bind(null, o.id, false)}><button>Desmarcar sinal</button></form>
  ) : (
    <BotaoAcao
      className={principal === 'sinal' ? 'pri grande' : ''}
      acao={marcarSinal.bind(null, o.id, true)}
      desfazer={marcarSinal.bind(null, o.id, false, avisouEm)}
      rotulo={`Recebi o sinal de ${dinheiro(valorSinal(o))}`}
      texto={`Sinal de ${dinheiro(valorSinal(o))} marcado como recebido`}
    />
  ));
  const lado = (
    <div className="lado">
      <Copiar texto={link} rotulo="Copiar link" feito="Link copiado!" />
      <a className="btn" href={link} target="_blank" rel="noopener">Ver como o cliente</a>
    </div>
  );
  const botaoPago = o.status !== 'pago' && o.status !== 'recusado' && (
    <BotaoAcao
      className={principal === 'pago' ? 'pri grande' : ''}
      acao={mudarStatus.bind(null, o.id, 'pago' as Status)}
      desfazer={mudarStatus.bind(null, o.id, o.status, avisouEm)}
      rotulo={principal === 'pago' ? `Recebi ${dinheiro(devido(o))}` : 'Marcar como pago'}
      texto={`Orçamento nº ${numero(o.numero)} marcado como pago`}
    />
  );

  return (
    <div className="env">
      <div className="env-top">
        <Link href="/painel/orcamentos">← Orçamentos</Link>
        <Link className="btn" href={`/painel/orcamento/${o.id}/editar`}>Editar</Link>
      </div>

      <p className="env-num">Orçamento nº {numero(o.numero)}{o.cliente ? ` · ${o.cliente}` : ''}</p>
      {(criado || salvo) && <p className="chip bom" role="status"><Check /> Salvo</p>}
      <h1>{titulo}</h1>
      <p className="sub">{resumo}</p>
      {dica && <p className="env-dica">{dica}</p>}
      {pedido && <blockquote className="pedido">“{pedido}”</blockquote>}

      {o.status !== 'recusado' && (
        <ol className="andamento" aria-label="Andamento">
          {passos.map((p, i) => (
            <li key={p.r} className={p.feito ? 'feito' : i === atual ? 'agora' : ''} aria-current={i === atual ? 'step' : undefined}>
              <span aria-hidden="true">{p.feito && <Check />}</span>
              {p.r}
              {p.feito ? <span className="sr-only"> (feito)</span> : null}
            </li>
          ))}
        </ol>
      )}

      {(principal === 'sinal' || principal === 'pago') && (
        <div className="env-acao">{principal === 'sinal' ? botaoSinal : botaoPago}</div>
      )}
      {principal === 'editar' && (
        <div className="env-acao"><Link className="btn pri grande" href={`/painel/orcamento/${o.id}/editar`}>Editar orçamento</Link></div>
      )}

      {o.status !== 'recusado' && (
        <>
          <div className="zap">
            <p>A mensagem que vai{o.tel ? '' : ' (você escolhe o contato no WhatsApp)'}</p>
            <div className="balao">{m.texto}</div>
          </div>
          <div className="env-bts">
            <a className={`btn wa grande${principal === 'whats' ? '' : ' leve'}`} href={m.href}><Zap /> {m.rotulo} no WhatsApp</a>
            {lado}
          </div>
        </>
      )}
      {o.status === 'recusado' && <div className="env-bts">{lado}</div>}

      <div className="secoes">
        <details open={avisou || (o.status !== 'aberto' && o.status !== 'ajuste')}>
          <summary>Pagamento <span>· {o.status === 'recusado' ? 'recusado' : situacaoPag}</span></summary>
          <div className="sec">
            {o.status === 'pago' ? (
              <p>Pago em {data(o.pago_em)}.</p>
            ) : o.status !== 'recusado' ? (
              <p>{e === 'sinal' ? `Aguardando sinal de ${dinheiro(valorSinal(o))}.` : e === 'restante' ? `Sinal recebido em ${data(o.sinal_pago_em)}. Falta ${dinheiro(devido(o))}.` : `A receber: ${dinheiro(devido(o))}.`}</p>
            ) : null}
            <div className="acts">
              {principal !== 'sinal' && botaoSinal}
              {principal !== 'pago' && botaoPago}
              {o.status === 'pago' && <form action={mudarStatus.bind(null, o.id, 'aprovado' as Status)}><button>Desfazer pagamento</button></form>}
              {o.status !== 'recusado' && o.status !== 'pago' && <form action={mudarStatus.bind(null, o.id, 'recusado' as Status)}><button className="link">Cliente recusou</button></form>}
              {o.status === 'recusado' && <form action={mudarStatus.bind(null, o.id, 'aberto' as Status)}><button>Reabrir orçamento</button></form>}
            </div>
          </div>
        </details>

        <details>
          <summary>Itens <span>· {o.itens.length} {o.itens.length === 1 ? 'item' : 'itens'}, {dinheiro(total)}</span></summary>
          <div className="sec">
            <ul className="sec-itens">
              {o.itens.map((it, i) => (
                <li key={i}><span>{it.d}{Number(it.q) !== 1 && <small> {it.q} × {dinheiro(Number(it.v))}</small>}</span><b>{dinheiro(Math.round(Number(it.q) * Number(it.v) * 100) / 100)}</b></li>
              ))}
              {Number(o.desconto) > 0 && <><li className="sub"><span>Subtotal</span><b>{dinheiro(sub)}</b></li><li className="sub"><span>Desconto</span><b>− {dinheiro(Number(o.desconto))}</b></li></>}
              <li className="tot"><span>Total</span><b>{dinheiro(total)}</b></li>
            </ul>
            {o.obs && <p className="note">{o.obs}</p>}
            {o.status !== 'pago' && <div className="acts"><Link className="btn" href={`/painel/orcamento/${o.id}/editar`}>Editar orçamento</Link></div>}
          </div>
        </details>

        {h && o.status !== 'recusado' && (
          <details open={aprovado && !o.confirmado_em && !!o.tel}>
            <summary>Serviço <span>· {agendaTexto(o.agenda)}</span></summary>
            <div className="sec">
              <p>{porExtenso(h.dia).replace(/^./, (c) => c.toUpperCase())}, às {h.hora}{o.endereco ? `, em ${o.endereco}` : ''}.</p>
              {o.confirmado_em && <p className="note" style={{ marginTop: 0 }}>Confirmação enviada em {data(o.confirmado_em)}.</p>}
              {!aprovado && <p className="note" style={{ marginTop: 0 }}>Depois que o cliente aprovar, aparece aqui o botão para confirmar a data com ele.</p>}
              <div className="acts">
                {aprovado && o.tel && <Confirmar id={o.id} href={linkWhats(o.tel, mensagemConfirmar(o, u.nome))} feito={!!o.confirmado_em} />}
                <a className="btn" href={`/painel/agenda/${o.id}/ics`} download>Pôr na agenda do celular</a>
              </div>
            </div>
          </details>
        )}

        <details>
          <summary>PDF e recibos</summary>
          <div className="sec">
            <p className="note" style={{ marginTop: 0 }}>Para imprimir ou mandar como arquivo. O link continua sendo o jeito mais fácil de aprovar e pagar.</p>
            <div className="acts">
              {documentos(o).map((d) => (
                <a key={d} className="btn" href={`${link}/pdf?doc=${d}`} target="_blank" rel="noopener">{NOME_DOC[d]}</a>
              ))}
            </div>
          </div>
        </details>

        <details>
          <summary>Histórico {ultimo && <span>· {(EVENTOS[ultimo.tipo] || (ultimo.tipo === 'status' && STATUS_EV[ultimo.texto]) || ultimo.tipo).toLowerCase()}</span>}</summary>
          <div className="sec">
            <ul className="tl">
              {evs.map((ev, i) => {
                const r = EVENTOS[ev.tipo] || (ev.tipo === 'status' ? STATUS_EV[ev.texto] : '');
                if (!r) return null;
                return <li key={i}>{r}{ev.texto && ev.tipo === 'ajuste' && <q>{ev.texto}</q>}<small>{dataHora(ev.criado_em)}</small></li>;
              })}
            </ul>
          </div>
        </details>

        <details>
          <summary>Mais opções</summary>
          <div className="sec">
            <p className="note" style={{ marginTop: 0 }}>Gerar um link novo desliga o antigo. Use se mandou para a pessoa errada.</p>
            <div className="acts">
              <form action={novoLink.bind(null, o.id)}><button>Gerar link novo</button></form>
            </div>
            <details style={{ marginTop: 12 }}>
              <summary>Apagar orçamento</summary>
              <p className="note">Isso apaga o orçamento e o histórico, e o link do cliente para de funcionar. Não dá para desfazer.</p>
              <form action={excluirOrcamento.bind(null, o.id)} className="acts"><button>Sim, apagar</button></form>
            </details>
          </div>
        </details>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
  );
}

function Zap() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" /></svg>
  );
}

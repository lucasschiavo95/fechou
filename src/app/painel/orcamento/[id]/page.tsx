import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exigirUsuario } from '@/lib/auth';
import { buscarOrcamento, eventos, origem } from '@/lib/dados';
import { data, dataHora, dinheiro } from '@/lib/format';
import { devido, etapa, linkWhats, numero, STATUS, valorSinal, type Status } from '@/lib/orc';
import Copiar from '@/components/Copiar';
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
  ajuste: 'Cliente pediu ajuste',
  avisou_pagamento: 'Cliente avisou que pagou',
  sinal_recebido: 'Você marcou o sinal como recebido',
  sinal_desfeito: 'Você desmarcou o sinal',
  novo_link: 'Você gerou um link novo (o antigo parou de funcionar)',
  confirmou: 'Você abriu a confirmação do serviço no WhatsApp',
};

export default async function PaginaOrcamento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ criado?: string }> }) {
  const u = await exigirUsuario();
  const { id } = await params;
  const { criado } = await searchParams;
  const catalogo = (await listarServicos(u.id)).map((s) => ({ nome: s.nome, preco: s.preco }));
  if (id === 'novo') {
    return (
      <>
        <h1>Novo orçamento</h1>
        <p className="sub">Ao salvar, o Fechou gera um link para você mandar ao cliente pelo WhatsApp.</p>
        {!u.pix_chave && <p className="tag alerta" style={{ marginTop: 12 }}>Sem chave Pix cadastrada, o link não mostra o Pix. <Link href="/painel/perfil">Cadastrar agora</Link></p>}
        <div className="ed"><Editor id={null} catalogo={catalogo} inicial={{ cliente: '', tel: '', itens: [], desconto: 0, sinal: 0, validade: u.validade || 15, agenda: '', endereco: '', obs: '' }} /></div>
      </>
    );
  }
  const o = await buscarOrcamento(u.id, id);
  if (!o) notFound();
  const [evs, base] = await Promise.all([eventos(o.id), origem()]);
  const link = `${base}/o/${o.token}`;
  const m = mensagemEnvio(o, u, link);
  const e = etapa(o);
  return (
    <>
      <p><Link href="/painel">← Meus orçamentos</Link></p>
      <h1 style={{ marginTop: 10 }}>Orçamento nº {numero(o.numero)}</h1>
      <p className="sub">Criado em {data(o.criado_em)}{o.cliente ? ` para ${o.cliente}` : ''} · {STATUS[o.status]}</p>
      <div className="ed">
        <Editor id={o.id} catalogo={catalogo} inicial={{ cliente: o.cliente, tel: o.tel, itens: o.itens, desconto: o.desconto, sinal: o.sinal, validade: o.validade, agenda: o.agenda, endereco: o.endereco, obs: o.obs }} />
        <aside className="side">
          {criado && <p className="ok" style={{ marginTop: 0, marginBottom: 10 }}>Orçamento salvo. Agora mande o link para o cliente.</p>}
          <h3>Link do cliente</h3>
          <p className="note" style={{ marginTop: 0 }}>Quem tem o link vê o orçamento, aprova e paga. Não precisa de conta.</p>
          <div className="linkbox"><input readOnly value={link} aria-label="Link do cliente" /><Copiar texto={link} /></div>
          <div className="acts">
            {o.status !== 'recusado' && <a className="btn wa" href={m.href}>{m.rotulo} no WhatsApp</a>}
            <a className="btn" href={link} target="_blank" rel="noopener">Ver como o cliente vê</a>
          </div>

          <h3 style={{ marginTop: 22 }}>Pagamento</h3>
          {o.status === 'pago' ? (
            <p>Pago em {data(o.pago_em)}.</p>
          ) : (
            <p>{e === 'sinal' ? `Aguardando sinal de ${dinheiro(valorSinal(o))}.` : e === 'restante' ? `Sinal recebido em ${data(o.sinal_pago_em)}. Falta ${dinheiro(devido(o))}.` : `A receber: ${dinheiro(devido(o))}.`}</p>
          )}
          {o.avisou_pagamento_em && o.status !== 'pago' && <p className="tag alerta">Cliente avisou que pagou em {dataHora(o.avisou_pagamento_em)}. Confira no app do banco antes de marcar.</p>}
          <div className="acts">
            {Number(o.sinal) > 0 && o.status !== 'pago' && (
              <form action={marcarSinal.bind(null, o.id, !o.sinal_pago_em)}><button>{o.sinal_pago_em ? 'Desmarcar sinal' : 'Sinal recebido'}</button></form>
            )}
            {o.status !== 'pago' && <form action={mudarStatus.bind(null, o.id, 'pago' as Status)}><button className="pri">Marcar como pago</button></form>}
            {o.status === 'pago' && <form action={mudarStatus.bind(null, o.id, 'aprovado' as Status)}><button>Desfazer pagamento</button></form>}
            {o.status !== 'recusado' && o.status !== 'pago' && <form action={mudarStatus.bind(null, o.id, 'recusado' as Status)}><button className="link">Cliente recusou</button></form>}
            {o.status === 'recusado' && <form action={mudarStatus.bind(null, o.id, 'aberto' as Status)}><button className="link">Reabrir</button></form>}
          </div>

          {(() => {
            const h = lerAgenda(o.agenda);
            if (!h || o.status === 'recusado') return null;
            const aprovado = o.status === 'aprovado' || o.status === 'pago';
            return (
              <>
                <h3 style={{ marginTop: 22 }}>Serviço</h3>
                <p style={{ marginTop: 0 }}>{porExtenso(h.dia).replace(/^./, (c) => c.toUpperCase())}, às {h.hora}{o.endereco ? `, em ${o.endereco}` : ''}.</p>
                {o.confirmado_em && <p className="note" style={{ marginTop: 0 }}>Confirmação enviada em {data(o.confirmado_em)}.</p>}
                {!aprovado && <p className="note" style={{ marginTop: 0 }}>Depois que o cliente aprovar, aparece aqui o botão para confirmar a data com ele.</p>}
                <div className="acts">
                  {aprovado && o.tel && <Confirmar id={o.id} href={linkWhats(o.tel, mensagemConfirmar(o, u.nome))} feito={!!o.confirmado_em} />}
                  <a className="btn" href={`/painel/agenda/${o.id}/ics`} download>Pôr na agenda do celular</a>
                </div>
              </>
            );
          })()}

          <h3 style={{ marginTop: 22 }}>PDF</h3>
          <p className="note" style={{ marginTop: 0 }}>Para imprimir ou mandar como arquivo. O link do cliente continua sendo o jeito mais fácil de aprovar e pagar.</p>
          <div className="acts">
            {documentos(o).map((d) => (
              <a key={d} className="btn" href={`${link}/pdf?doc=${d}`} target="_blank" rel="noopener">{NOME_DOC[d]}</a>
            ))}
          </div>

          <h3 style={{ marginTop: 22 }}>Histórico</h3>
          <ul className="tl">
            {evs.filter((ev) => ev.tipo !== 'status').map((ev, i) => (
              <li key={i}>{EVENTOS[ev.tipo] || ev.tipo}{ev.texto && ev.tipo === 'ajuste' && <q>{ev.texto}</q>}<small>{dataHora(ev.criado_em)}</small></li>
            ))}
          </ul>

          <details style={{ marginTop: 18 }}>
            <summary>Mais opções</summary>
            <p className="note">Gerar um link novo desliga o antigo. Use se mandou para a pessoa errada.</p>
            <div className="acts">
              <form action={novoLink.bind(null, o.id)}><button>Gerar link novo</button></form>
            </div>
            <details style={{ marginTop: 8 }}>
              <summary>Apagar orçamento</summary>
              <p className="note">Isso apaga o orçamento e o histórico, e o link do cliente para de funcionar. Não dá para desfazer.</p>
              <form action={excluirOrcamento.bind(null, o.id)} className="acts"><button>Sim, apagar</button></form>
            </details>
            <div>
            </div>
          </details>
        </aside>
      </div>
    </>
  );
}

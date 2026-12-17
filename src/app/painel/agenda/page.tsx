import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { diaDaSemana, lerAgenda, mensagemConfirmar, montarAgenda, numeroDoDia, somarDias, tituloDoDia, hojeEmBrasilia, type Dia } from '@/lib/agenda';
import { orcamentosDaAgenda, origem } from '@/lib/dados';
import { data, dinheiro } from '@/lib/format';
import { devido, etapa, linkWhats, numero, totais, valorSinal, type Orcamento, type Perfil } from '@/lib/orc';
import { mensagemEnvio } from '../mensagens';
import Confirmar from './Confirmar';
import Icone from '@/components/Icone';
import { situacao } from '@/lib/pendencias';

export const metadata = { title: 'Agenda · Fechou' };

function pagamento(o: Orcamento) {
  const e = etapa(o);
  if (e === 'pago') return 'pago';
  if (e === 'sinal') return `aguarda sinal de ${dinheiro(valorSinal(o))}`;
  if (e === 'restante') return `sinal recebido · falta ${dinheiro(devido(o))}`;
  return `a receber ${dinheiro(devido(o))}`;
}

const mapa = (endereco: string, cidade: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([endereco, cidade].filter(Boolean).join(', '))}`;

function Servico({ o, u, base, passado }: { o: Orcamento; u: Perfil; base: string; passado?: boolean }) {
  const h = lerAgenda(o.agenda)!;
  const itens = o.itens.filter((i) => i.d).map((i) => i.d).join(', ');
  const aprovado = o.status === 'aprovado' || o.status === 'pago';
  const st = situacao(o);
  const cobrar = passado && o.status === 'aprovado' ? mensagemEnvio(o, u, `${base}/o/${o.token}`) : null;
  return (
    <div className="ag">
      <b>{h.hora}</b>
      <div>
        <strong>{o.cliente || 'Cliente sem nome'}</strong>
        {o.endereco && <small><a href={mapa(o.endereco, u.cidade)} target="_blank" rel="noopener">{o.endereco}</a></small>}
        {itens && <small>{itens}</small>}
        <small>nº {numero(o.numero)} · {dinheiro(totais(o).total)} · {pagamento(o)}</small>
        <span className={`st ${st.tom}`}><Icone nome={st.icone} tam={15} traco={2.4} />{st.t}</span>
        {aprovado && !passado && o.confirmado_em && <span className="tag bom">Confirmação enviada em {data(o.confirmado_em)}</span>}
      </div>
      <div className="ac">
        {cobrar && <a className="btn wa tom" href={cobrar.href}>{cobrar.rotulo} no WhatsApp</a>}
        {!passado && aprovado && o.tel && <Confirmar id={o.id} href={linkWhats(o.tel, mensagemConfirmar(o, u.nome))} feito={!!o.confirmado_em} />}
        {!passado && <a className="btn" href={`/painel/agenda/${o.id}/ics`} download>Pôr na agenda do celular</a>}
        <Link className="btn" href={`/painel/orcamento/${o.id}`}>Abrir</Link>
      </div>
    </div>
  );
}

function Dias({ dias, hoje, u, base, passado }: { dias: Dia[]; hoje: string; u: Perfil; base: string; passado?: boolean }) {
  return dias.map((d) => (
    <section key={d.dia} id={`dia-${d.dia}`} aria-labelledby={`t-${d.dia}`}>
      <h3 className="dh" id={`t-${d.dia}`}>{tituloDoDia(d.dia, hoje).replace(/^./, (c) => c.toUpperCase())}</h3>
      {d.servicos.map((o) => <Servico key={o.id} o={o} u={u} base={base} passado={passado} />)}
    </section>
  ));
}

export default async function Agenda() {
  const u = await exigirUsuario();
  const hoje = hojeEmBrasilia(new Date());
  const [orcs, base] = await Promise.all([orcamentosDaAgenda(u.id, somarDias(hoje, -60)), origem()]);
  const a = montarAgenda(orcs, new Date());
  const vazio = !a.proximos.length && !a.passados.length && !a.semData.length;
  return (
    <>
      <h1>Agenda</h1>
      <p className="sub">Os serviços com data marcada. A data entra pelo orçamento, em Mais detalhes.</p>

      <ol className="week" aria-label="Próximos 7 dias">
        {a.semana.map((d, i) => {
          const conteudo = (
            <>
              <small>{i === 0 ? 'hoje' : diaDaSemana(d.dia)}</small>
              <b>{numeroDoDia(d.dia)}</b>
              <span>{d.n ? `${d.n} ${d.n === 1 ? 'serviço' : 'serviços'}` : ''}</span>
            </>
          );
          return (
            <li key={d.dia} className={`day${d.n ? ' tem' : ''}`}>
              {d.n ? <a href={`#dia-${d.dia}`} aria-label={`${tituloDoDia(d.dia, a.hoje)}: ${d.n} ${d.n === 1 ? 'serviço' : 'serviços'}`}>{conteudo}</a> : conteudo}
            </li>
          );
        })}
      </ol>

      {vazio ? (
        <div className="empty">
          <b>Nenhum serviço marcado</b>
          Ao criar ou editar um orçamento, preencha a data do serviço. Ele aparece aqui, com o botão para confirmar com o cliente pelo WhatsApp.
          <div className="acts" style={{ justifyContent: 'center' }}><Link className="btn pri" href="/painel/orcamento/novo">Novo orçamento</Link></div>
        </div>
      ) : (
        <>
          {a.proximos.length ? <Dias dias={a.proximos} hoje={a.hoje} u={u} base={base} /> : <p className="note">Nenhum serviço marcado daqui para a frente.</p>}

          {a.semData.length > 0 && (
            <section aria-labelledby="t-semdata" style={{ marginTop: 30 }}>
              <h2 id="t-semdata" style={{ fontSize: 18 }}>Aprovados sem data</h2>
              {a.semData.map((o) => (
                <div className="ag" key={o.id}>
                  <b aria-hidden="true">—</b>
                  <div><strong>{o.cliente || 'Cliente sem nome'}</strong><small>nº {numero(o.numero)} · {dinheiro(totais(o).total)} · aprovado em {data(o.aprovado_em)}</small></div>
                  <div className="ac"><Link className="btn" href={`/painel/orcamento/${o.id}#agenda`}>Marcar data</Link></div>
                </div>
              ))}
            </section>
          )}

          {a.passados.length > 0 && (
            <section aria-labelledby="t-passados" style={{ marginTop: 30 }}>
              <h2 id="t-passados" style={{ fontSize: 18 }}>Já passou a data e falta receber</h2>
              <p className="note" style={{ marginTop: 4 }}>Serviços dos últimos 60 dias. Quando receber, abra e marque como pago.</p>
              <Dias dias={a.passados} hoje={a.hoje} u={u} base={base} passado />
            </section>
          )}
        </>
      )}
    </>
  );
}

import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { listarOrcamentos, origem } from '@/lib/dados';
import { dinheiro } from '@/lib/format';
import { devido, etapa, linkWhats, numero, primeiroNome, totais, valorSinal, type Orcamento } from '@/lib/orc';
import { anoMes, MESES, pagamentosDe } from '@/lib/faturamento';
import { conferirChave } from '@/lib/pix';
import { lerAgenda, mensagemConfirmar } from '@/lib/agenda';
import { pendencias, saudacao, type Pendencia } from '@/lib/pendencias';
import Icone from '@/components/Icone';
import { BotaoAcao } from '@/components/Aviso';
import { marcarSinal, mudarStatus } from './acoes';
import { mensagemEnvio } from './mensagens';
import Confirmar from './agenda/Confirmar';
import ListaOrcamentos from './ListaOrcamentos';
import LigarAvisos from './LigarAvisos';
import { chavesVapid } from '@/lib/config';

export const metadata = { title: 'Início · Fechou' };

const ha = (n: number) => (n <= 1 ? 'há 1 dia' : `há ${n} dias`);

export default async function Painel({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const u = await exigirUsuario();
  const { senha } = await searchParams;
  const pix = conferirChave(u.pix_tipo, u.pix_chave);
  const agora = new Date();
  const [lista, base, vapid] = await Promise.all([listarOrcamentos(u.id), origem(), chavesVapid()]);
  const link = (o: Orcamento) => `${base}/o/${o.token}`;

  const pend = pendencias(lista, agora);
  const aReceber = lista.filter((o) => o.status === 'aprovado').reduce((a, o) => a + devido(o), 0);
  const hoje = anoMes(agora);
  const recebidoMes = lista
    .flatMap(pagamentosDe)
    .filter((p) => { const m = anoMes(p.data); return m.ano === hoje.ano && m.mes === hoje.mes; })
    .reduce((a, p) => a + p.valor, 0);

  const semPix = !u.pix_chave || !pix.ok;
  const total = pend.length + (semPix ? 1 : 0);
  const primeiras = pend.slice(0, 5);
  const resto = pend.slice(5);

  return (
    <div className={`inicio${semPix || pend.length > 0 ? ' dois' : ''}`}>
      <header className="ini-topo">
      <h1>{saudacao(agora)}{u.nome ? `, ${primeiroNome(u.nome)}` : ''}</h1>
      <p className="sub">{total === 0 ? (lista.length ? 'Nada para resolver agora.' : 'Vamos ao primeiro orçamento?') : total === 1 ? '1 coisa para resolver' : `${total} coisas para resolver`}</p>
      {senha && <p className="ok" role="status">Senha nova salva.</p>}
      </header>

      {(semPix || pend.length > 0) && (
        <section aria-label="Para fazer agora" className="pends">
          {semPix && (
            <div className="pend forte">
              <div className="pend-t"><Icone nome="alerta" tam={22} /><div><b>{u.pix_chave ? 'Sua chave Pix tem um problema' : 'Cadastre sua chave Pix'}</b><small>{u.pix_chave ? (!pix.ok && pix.erro) || 'O cliente não consegue pagar pelo link.' : 'Sem ela, o cliente não consegue pagar pelo link.'}</small></div></div>
              <div className="pend-b"><Link className="btn pri" href={u.pix_chave ? '/painel/perfil' : '/painel/comecar?passo=2'}>{u.pix_chave ? 'Corrigir agora' : 'Cadastrar Pix'}</Link></div>
            </div>
          )}
          {primeiras.map((p) => <Cartao key={p.tipo + p.o.id} p={p} link={link(p.o)} nome={u.nome} />)}
          {resto.length > 0 && (
            <details className="mais-pends">
              <summary>Ver mais {resto.length}</summary>
              <div className="pends">{resto.map((p) => <Cartao key={p.tipo + p.o.id} p={p} link={link(p.o)} nome={u.nome} />)}</div>
            </details>
          )}
        </section>
      )}

      <div className="ini-lado">
      {lista.length > 0 && <LigarAvisos vapid={vapid.publicKey} modo="inicio" />}

      <Link className="ganhos" href="/painel/faturamento">
        <span><b>{dinheiro(aReceber)}</b><small>a receber</small></span>
        <span><b>{dinheiro(recebidoMes)}</b><small>recebido em {MESES[hoje.mes - 1]}</small></span>
        <Icone nome="seta" />
        <span className="sr-only">Ver ganhos por mês</span>
      </Link>

      <h2 className="inicio-h2">Últimos orçamentos</h2>
      {!lista.length ? (
        <div className="empty"><b>Nenhum orçamento ainda</b>Crie o primeiro e mande o link para o cliente aprovar.<div className="acts" style={{ justifyContent: 'center' }}><Link className="btn pri" href="/painel/orcamento/novo">Criar orçamento</Link></div></div>
      ) : (
        <>
          <ListaOrcamentos lista={lista.slice(0, 3)} agora={agora} />
          {lista.length > 3 && <p className="ver-todos"><Link href="/painel/orcamentos">Ver todos os {lista.length} orçamentos</Link></p>}
        </>
      )}
      </div>
    </div>
  );
}

function Cartao({ p, link, nome }: { p: Pendencia; link: string; nome: string }) {
  const o = p.o;
  const quem = primeiroNome(o.cliente) || 'O cliente';
  const ref = `nº ${numero(o.numero)} · ${dinheiro(totais(o).total)}`;
  const abrir = <Link className="btn" href={`/painel/orcamento/${o.id}`}>Abrir</Link>;
  const m = mensagemEnvio(o, { nome }, link);
  const zap = (rotulo: string, href = m.href) => <a className="btn wa tom" href={href}><Icone nome="zap" />{rotulo} no WhatsApp</a>;
  let ico = 'alerta';
  let titulo: string;
  let sub: string;
  let botoes: React.ReactNode;
  let forte = false;
  switch (p.tipo) {
    case 'conferir': {
      const e = etapa(o);
      const avisouEm = new Date(o.avisou_pagamento_em!).toISOString();
      forte = true;
      ico = 'dinheiro';
      titulo = `${quem} avisou que pagou${e === 'sinal' ? ' o sinal' : e === 'restante' ? ' o restante' : ''}`;
      sub = `${dinheiro(devido(o))} · confira no app do banco`;
      botoes = (
        <>
          {e === 'sinal'
            ? <BotaoAcao className="pri" acao={marcarSinal.bind(null, o.id, true)} desfazer={marcarSinal.bind(null, o.id, false, avisouEm)} rotulo="Recebi o sinal" texto={`Sinal de ${primeiroNome(o.cliente) || 'cliente'} marcado como recebido`} />
            : <BotaoAcao className="pri" acao={mudarStatus.bind(null, o.id, 'pago')} desfazer={mudarStatus.bind(null, o.id, o.status, avisouEm)} rotulo="Recebi" texto={`Orçamento de ${primeiroNome(o.cliente) || 'cliente'} marcado como pago`} />}
          {abrir}
        </>
      );
      break;
    }
    case 'mudanca':
      ico = 'lapis';
      titulo = `${quem} pediu uma mudança`;
      sub = ref;
      botoes = <><Link className="btn" href={`/painel/orcamento/${o.id}/editar`}>Editar orçamento</Link>{abrir}</>;
      break;
    case 'confirmar': {
      const h = lerAgenda(o.agenda)!;
      ico = 'agenda';
      titulo = `${p.quando}, ${h.hora} · ${o.cliente || 'Cliente sem nome'}`;
      sub = `${o.endereco ? o.endereco + ' · ' : ''}ainda não confirmado`;
      botoes = <Confirmar id={o.id} href={linkWhats(o.tel, mensagemConfirmar(o, nome))} feito={false} />;
      break;
    }
    case 'cobrar_servico':
      ico = 'dinheiro';
      titulo = `O serviço de ${quem === 'O cliente' ? 'o cliente' : quem} já passou`;
      sub = `falta receber ${dinheiro(devido(o))} · nº ${numero(o.numero)}`;
      botoes = zap('Cobrar');
      break;
    case 'cobrar_sinal':
      ico = 'dinheiro';
      titulo = `${quem} aprovou, falta o sinal`;
      sub = `${dinheiro(valorSinal(o))} · aprovado ${ha(Math.floor((Date.now() - new Date(o.aprovado_em!).getTime()) / 864e5))}`;
      botoes = zap('Cobrar sinal');
      break;
    case 'nao_abriu':
      ico = 'espera';
      titulo = `${quem} não abriu o orçamento`;
      sub = `Criado ${ha(p.dias)} · ${ref}`;
      botoes = zap('Lembrar');
      break;
    case 'sem_resposta':
      ico = 'olho';
      titulo = `${quem} abriu e não respondeu`;
      sub = `Abriu ${ha(p.dias)} · ${ref}`;
      botoes = zap('Lembrar');
      break;
  }
  return (
    <div className={`pend${forte ? ' forte' : ''}`}>
      <div className="pend-t"><Icone nome={ico} tam={22} /><div><Link href={`/painel/orcamento/${o.id}`}><b>{titulo}</b></Link><small>{sub}</small></div></div>
      <div className="pend-b">{botoes}</div>
    </div>
  );
}

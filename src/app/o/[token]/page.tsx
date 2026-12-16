import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { usuarioAtual } from '@/lib/auth';
import { avisarDono } from '@/lib/avisos';
import { q } from '@/lib/db';
import { buscarPorToken, registrar } from '@/lib/dados';
import { agendaTexto, corValida, data, dinheiro, iniciais, tintaSobre } from '@/lib/format';
import { devido, etapa, linkWhats, numero, totais, valorSinal, validoAte, vencido } from '@/lib/orc';
import { documentos, pixDoOrcamento } from '@/lib/cobranca';
import { hojeEmBrasilia, lerAgenda } from '@/lib/agenda';
import Copiar from '@/components/Copiar';
import { aprovar, avisarPagamento } from './acoes';
import Ajuste from './Ajuste';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = await buscarPorToken((await params).token);
  if (!r) return { title: 'Orçamento não encontrado', robots: { index: false } };
  const t = `Orçamento nº ${numero(r.orc.numero)}${r.dono.nome ? ' · ' + r.dono.nome : ''}`;
  const d = `Total ${dinheiro(totais(r.orc).total)}. Toque para ver os detalhes, aprovar e pagar com Pix.`;
  return { title: t, description: d, robots: { index: false, follow: false }, openGraph: { title: t, description: d } };
}

// Robôs que abrem o link para montar a prévia no WhatsApp não contam como "cliente abriu".
const ROBO = /whatsapp|facebookexternalhit|telegrambot|slackbot|twitterbot|discordbot|bot\b|crawler|spider|preview/i;

export default async function PaginaCliente({ params }: P) {
  const { token } = await params;
  const r = await buscarPorToken(token);
  if (!r) notFound();
  const { orc: o, dono } = r;

  const eu = await usuarioAtual();
  const ehDono = eu?.id === dono.id;
  const ua = (await headers()).get('user-agent') || '';
  if (!ehDono && !o.visto_em && !ROBO.test(ua)) {
    // Só a primeira abertura conta (e avisa): duas abas ao mesmo tempo não geram dois avisos.
    const primeira = await q('update orcamentos set visto_em=now() where id=$1 and visto_em is null returning id', [o.id]);
    if (primeira.length) {
      await registrar(o.id, 'visto');
      await avisarDono(dono.id, o, 'visto');
    }
  }

  const { total } = totais(o);
  const e = etapa(o);
  const falta = devido(o);
  const venc = vencido(o);
  const pix = pixDoOrcamento(o, dono).codigo;
  const qr = pix ? await QRCode.toString(pix, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }) : '';
  const cor = corValida(dono.cor);
  const falar = dono.whats ? linkWhats(dono.whats, `Olá! Tenho uma dúvida sobre o orçamento nº ${numero(o.numero)}.`) : '';
  const podeAprovar = (o.status === 'aberto' || o.status === 'ajuste') && !venc;
  const rotuloPix = e === 'sinal' ? 'Sinal para confirmar a data' : e === 'restante' ? 'Restante a pagar' : 'Valor a pagar';
  const recebedor = dono.pix_nome || dono.nome || 'o prestador';
  const quem = dono.nome || 'O prestador';
  const h = lerAgenda(o.agenda);
  const aprovado = o.status === 'aprovado';
  const marcarAgenda = (aprovado || o.status === 'pago') && (h?.dia ?? '') >= hojeEmBrasilia(new Date());
  const docs = documentos(o).reverse();

  const resumo = (
    <section className="cartao" aria-label="Resumo do orçamento">
      <small className="mut">{e === 'pago' ? 'Recibo' : 'Orçamento'} nº {numero(o.numero)}{o.cliente ? ` para ${o.cliente}` : ''} · {data(o.criado_em)}</small>
      <b className="valor">{dinheiro(total)}</b>
      {o.sinal > 0 && e === 'sinal' && <p className="linha">Sinal de <b>{dinheiro(valorSinal(o))}</b> para confirmar a data</p>}
      {o.sinal > 0 && e === 'restante' && <p className="linha">Sinal pago · falta <b>{dinheiro(falta)}</b></p>}
      {(h || o.endereco) && (
        <div className="quando">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
          <div>{h && <b>{agendaTexto(o.agenda).replace(/^./, (c) => c.toUpperCase())}</b>}{h && o.endereco && <br />}{o.endereco && <span className="mut">{o.endereco}</span>}</div>
        </div>
      )}
    </section>
  );

  const detalhes = (
    <>
      <section className="cartao itens" aria-label="Itens do orçamento">
        {o.itens.map((i, k) => (
          <div className="it" key={k}>
            <span>{i.d}{i.q !== 1 && <span className="mut"> × {i.q} de {dinheiro(i.v)}</span>}</span>
            <span>{dinheiro(i.q * i.v)}</span>
          </div>
        ))}
        {o.desconto > 0 && <div className="it mut"><span>Desconto</span><span>− {dinheiro(o.desconto)}</span></div>}
        <div className="it total"><span>Total</span><span>{dinheiro(total)}</span></div>
      </section>
      {(o.obs || e !== 'pago') && (
        <p className="obs">{o.obs}{o.obs && e !== 'pago' ? ' ' : ''}{e !== 'pago' && `Vale até ${data(validoAte(o))}.`}</p>
      )}
    </>
  );

  const pagar = pix ? (
    <section className="cartao pagar" aria-labelledby="t-pagar">
      <h2 id="t-pagar" className="mut">{rotuloPix}</h2>
      <b className="valor">{dinheiro(falta)}</b>
      <p className="quem">No app do banco, confira se quem recebe é <b>{recebedor}</b>.</p>
      {o.avisou_pagamento_em ? (
        <p className="ok" role="status">Você avisou que pagou. {quem} vai conferir e confirmar.</p>
      ) : (
        <>
          <ol className="passos3 so-celular">
            <li><span>Toque em <b>Copiar código Pix</b></span></li>
            <li><span>No app do banco, escolha <b>Pix copia e cola</b></span></li>
            <li><span>Volte aqui e toque em <b>Já paguei</b></span></li>
          </ol>
          <ol className="passos3 so-largo">
            <li><span>Abra o app do banco no celular e escolha <b>Pix</b></span></li>
            <li><span>Leia o QR Code abaixo</span></li>
            <li><span>Depois de pagar, toque em <b>Já paguei</b></span></li>
          </ol>
        </>
      )}
      <div className="qr-largo so-largo" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR Code Pix" />
      <div className="pilha">
        <Copiar texto={pix} rotulo="Copiar código Pix" feito="Código copiado! Agora abra o app do banco" className={`grande ${o.avisou_pagamento_em ? '' : 'pri'}`} />
        {!o.avisou_pagamento_em && <form action={avisarPagamento.bind(null, token)}><button className="grande">Já paguei</button></form>}
      </div>
      <details className="qr-alt so-celular">
        <summary>Pagar por outro aparelho (QR Code)</summary>
        <div className="qr-largo" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR Code Pix" />
        <p className="codigo">{pix}</p>
      </details>
    </section>
  ) : (
    <section className="cartao pagar" aria-labelledby="t-pagar">
      <h2 id="t-pagar" className="mut">{rotuloPix}</h2>
      <b className="valor">{dinheiro(falta)}</b>
      <p className="linha">Combine a forma de pagamento com {quem}{dono.whats ? ' pelo WhatsApp' : ''}.</p>
    </section>
  );

  return (
    <main className="cl" style={{ ['--c' as string]: cor, ['--ci' as string]: tintaSobre(cor) }}>
      <header className="cl-top">
        <div className="mono" aria-hidden="true">{iniciais(dono.nome)}</div>
        <div><b>{dono.nome || 'Orçamento'}</b><span>{[dono.prof, dono.cidade].filter(Boolean).join(' · ')}</span></div>
      </header>
      <div className="cl-corpo">
        {ehDono && <p className="tag alerta">Você está vendo como o cliente vê. Sua visita não conta como “cliente abriu”.</p>}

        {e === 'pago' ? (
          <p className="chip bom" role="status"><Check />Pago em {data(o.pago_em)}. Obrigado!</p>
        ) : aprovado ? (
          <p className="chip bom" role="status"><Check />Você aprovou em {data(o.aprovado_em)}. {quem} já foi avisado.</p>
        ) : o.status === 'ajuste' ? (
          <p className="chip" role="status">Seu pedido de mudança foi enviado. Se preferir, pode aprovar assim mesmo.</p>
        ) : null}

        {aprovado ? (
          <>
            {pagar}
            {resumo}
            {detalhes}
          </>
        ) : (
          <>
            {resumo}
            {detalhes}
            {e === 'pago' && <p className="linha">{quem} confirmou o pagamento de {dinheiro(total)}. Esta página vale como recibo.</p>}
            {o.status === 'recusado' && <p className="aviso">Este orçamento foi encerrado. Fale com {quem} se quiser retomar.</p>}
            {venc && o.status !== 'recusado' && <p className="aviso">Este orçamento venceu em {data(validoAte(o))}. Peça um novo a {quem}.</p>}
          </>
        )}

        <div className="links">
          {o.status !== 'recusado' && e !== 'pago' && <Ajuste token={token} nome={quem} />}
          {docs.map((d) => (
            <a key={d} href={`/o/${token}/pdf?doc=${d}`} target="_blank" rel="noopener">{e === 'pago' && d === 'recibo' ? 'Baixar recibo em PDF' : d === 'orcamento' ? 'Baixar PDF' : 'Recibo do sinal em PDF'}</a>
          ))}
          {marcarAgenda && <a href={`/o/${token}/ics`} download>Pôr na minha agenda</a>}
        </div>
        {falar && <a className="falar" href={falar}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" /></svg>Dúvida? Falar com {quem}</a>}
        <p className="rodape">Orçamento feito com Fechou</p>
      </div>

      {podeAprovar && (
        <div className="cl-barra">
          <form action={aprovar.bind(null, token)}><button className="pri grande">Aprovar orçamento de {dinheiro(total)}</button></form>
          <small>{pix ? `Depois você paga ${o.sinal > 0 ? 'o sinal ' : ''}com Pix, aqui mesmo` : `${quem} recebe o aviso na hora`}</small>
        </div>
      )}
    </main>
  );
}

function Check() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>;
}

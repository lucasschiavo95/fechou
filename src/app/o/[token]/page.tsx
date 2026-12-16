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

  const { sub, total } = totais(o);
  const e = etapa(o);
  const falta = devido(o);
  const venc = vencido(o);
  const pix = pixDoOrcamento(o, dono).codigo;
  const qr = pix ? await QRCode.toString(pix, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }) : '';
  const cor = corValida(dono.cor);
  const falar = dono.whats ? linkWhats(dono.whats, `Olá! Tenho uma dúvida sobre o orçamento nº ${numero(o.numero)}.`) : '';
  const podeAprovar = (o.status === 'aberto' || o.status === 'ajuste') && !venc;
  const rotuloPix = e === 'sinal' ? 'Sinal para confirmar' : e === 'restante' ? 'Restante a pagar' : 'Valor a pagar';

  return (
    <main className="cl" style={{ ['--c' as string]: cor, ['--ci' as string]: tintaSobre(cor) }}>
      {ehDono && <p className="tag alerta" style={{ marginBottom: 14 }}>Você está vendo como o cliente vê. Sua visita não conta como “cliente abriu”.</p>}
      <article className="folha">
        <div className="fh">
          <div className="mono" aria-hidden="true">{iniciais(dono.nome)}</div>
          <div><b>{dono.nome}</b><span>{[dono.prof, dono.cidade].filter(Boolean).join(' · ')}</span></div>
          <div className="n"><b>{e === 'pago' ? 'Recibo' : 'Orçamento'}</b><span>nº {numero(o.numero)} · {data(o.criado_em)}</span></div>
        </div>
        <div className="para">
          <small>Para</small><b>{o.cliente || 'Cliente'}</b>
          {(o.agenda || o.endereco) && <div style={{ marginTop: 4 }}>{[o.agenda && `Serviço marcado para ${agendaTexto(o.agenda)}`, o.endereco].filter(Boolean).join(' · ')}</div>}
        </div>
        <table>
          <thead><tr><th>Serviço</th><th className="r">Qtd.</th><th className="r">Valor</th><th className="r">Subtotal</th></tr></thead>
          <tbody>{o.itens.map((i, k) => <tr key={k}><td>{i.d}</td><td className="r">{i.q}</td><td className="r">{dinheiro(i.v)}</td><td className="r">{dinheiro(i.q * i.v)}</td></tr>)}</tbody>
        </table>
        <div className="ft">
          {o.desconto > 0 && <span>Subtotal {dinheiro(sub)} · desconto {dinheiro(o.desconto)}</span>}
          <span>Total</span><b>{dinheiro(total)}</b>
          {o.sinal > 0 && e !== 'pago' && <span>Sinal de {o.sinal}% para confirmar: {dinheiro(valorSinal(o))}{o.sinal < 100 ? ` · restante ao terminar: ${dinheiro(total - valorSinal(o))}` : ''}</span>}
        </div>
        {o.obs && <p className="obs">{o.obs}</p>}
        {e !== 'pago' && <p className="obs" style={{ color: '#55554f' }}>Válido até {data(validoAte(o))}.</p>}
      </article>

      {e === 'pago' ? (
        <section className="passo feito"><h2>Pago. Obrigado!</h2><p style={{ marginTop: 6 }}>{dono.nome} confirmou o pagamento de {dinheiro(total)} em {data(o.pago_em)}. Esta página vale como recibo.</p></section>
      ) : (
        <>
          <section className={`passo ${podeAprovar ? '' : o.status === 'aprovado' ? 'feito' : ''}`}>
            <h2>1. Aprovar o orçamento</h2>
            {o.status === 'aprovado' ? (
              <p style={{ marginTop: 6 }}>Você aprovou em {data(o.aprovado_em)}. {dono.nome} já foi avisado.</p>
            ) : o.status === 'recusado' ? (
              <p style={{ marginTop: 6 }}>Este orçamento foi encerrado. Fale com {dono.nome} se quiser retomar.</p>
            ) : venc ? (
              <p style={{ marginTop: 6 }}>Este orçamento venceu em {data(validoAte(o))}. Peça um novo a {dono.nome}.</p>
            ) : (
              <>
                {o.status === 'ajuste' && <p style={{ marginTop: 6 }}>Seu pedido de ajuste foi enviado. Se preferir, pode aprovar assim mesmo.</p>}
                <form action={aprovar.bind(null, token)} className="acts"><button className="pri grande">Aprovar orçamento de {dinheiro(total)}</button></form>
              </>
            )}
            {o.status !== 'recusado' && <div style={{ marginTop: 10 }}><Ajuste token={token} nome={dono.nome || 'O prestador'} /></div>}
          </section>

          {!pix && o.status !== 'recusado' && (
            <section className="passo">
              <h2>2. Pagamento</h2>
              <p style={{ marginTop: 6 }}>{dinheiro(falta)}{e === 'sinal' ? ' de sinal' : ''}. Combine a forma de pagamento com {dono.nome || 'o prestador'}{dono.whats ? ' pelo WhatsApp' : ''}.</p>
            </section>
          )}
          {pix && o.status !== 'recusado' && (
            <section className="passo">
              <h2>2. Pagar com Pix</h2>
              <div className="pix">
                <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR Code Pix" />
                <div>
                  <span className="note" style={{ margin: 0, display: 'block' }}>{rotuloPix}</span>
                  <b>{dinheiro(falta)}</b>
                  <p className="note">Abra o app do banco, escolha Pix e leia o QR Code ou use o Pix copia e cola.</p>
                  <div className="acts"><Copiar texto={pix} rotulo="Copiar Pix copia e cola" className="pri" /></div>
                </div>
              </div>
              <p className="codigo">{pix}</p>
              <div className="acts">
                {o.avisou_pagamento_em ? (
                  <p className="ok" style={{ margin: 0 }}>Você avisou que pagou. {dono.nome} vai confirmar.</p>
                ) : (
                  <form action={avisarPagamento.bind(null, token)}><button>Já paguei</button></form>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <div className="acts" style={{ justifyContent: 'center' }}>
        {(o.status === 'aprovado' || o.status === 'pago') && (lerAgenda(o.agenda)?.dia ?? '') >= hojeEmBrasilia(new Date()) && (
          <a className="btn" href={`/o/${token}/ics`} download>Pôr o serviço na minha agenda</a>
        )}
        {documentos(o).reverse().map((d) => (
          <a key={d} className="btn" href={`/o/${token}/pdf?doc=${d}`} target="_blank" rel="noopener">{e === 'pago' && d === 'recibo' ? 'Baixar recibo em PDF' : d === 'orcamento' ? 'Baixar orçamento em PDF' : 'Baixar recibo do sinal em PDF'}</a>
        ))}
      </div>
      {falar && <div className="acts" style={{ justifyContent: 'center' }}><a className="btn wa" href={falar}>Falar com {dono.nome} no WhatsApp</a></div>}
      <p className="rodape">Orçamento feito com Fechou</p>
    </main>
  );
}

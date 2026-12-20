import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/auth';
import './vendas.css';

export const metadata: Metadata = {
  title: 'Fechou: orçamento com Pix para autônomos',
  description: 'Monte o orçamento no celular, mande o link pelo WhatsApp e o cliente aprova e paga com Pix. Grátis durante o teste.',
  openGraph: {
    title: 'Fechou: orçamento com Pix, pronto em 1 minuto',
    description: 'Monte no celular, mande pelo WhatsApp e o cliente aprova e paga com Pix, direto na sua conta.',
    locale: 'pt_BR',
    type: 'website',
  },
};

// Ícones dos recursos: traço simples, no tamanho 44.
const RECURSOS: [string, string, string][] = [
  ['Pix com o valor certo', 'O QR Code e o Pix copia e cola já levam o valor do orçamento, do sinal ou do restante. O dinheiro vai direto para a sua conta.', '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="26" y="6" width="12" height="12" rx="2"/><rect x="6" y="26" width="12" height="12" rx="2"/><path d="M26 26h5v5h-5zM33 33h5v5h-5zM26 35h3M35 26h3"/>'],
  ['Aprovação pelo link', 'O cliente aprova ou pede uma mudança pelo celular, sem instalar nada. Você vê na hora quem abriu e quem aprovou.', '<path d="M8 23l9 9L36 12"/>'],
  ['Sinal de entrada', 'Peça 30% ou 50% para confirmar o horário. Depois o app lembra você de cobrar o restante.', '<circle cx="22" cy="22" r="16"/><path d="M22 6v16h16"/>'],
  ['Lembrete de cobrança', 'Um toque abre o WhatsApp com uma mensagem educada lembrando do pagamento, já com o link do Pix.', '<path d="M12 30V20a10 10 0 0 1 20 0v10l3 4H9z"/><path d="M18 38a4 4 0 0 0 8 0"/>'],
  ['Agenda de serviços', 'Marque dia, hora e endereço. Confirme com o cliente e coloque na agenda do celular.', '<rect x="6" y="9" width="32" height="29" rx="3"/><path d="M6 17h32M14 5v8M30 5v8M14 25h5M25 25h5M14 31h5"/>'],
  ['Seus serviços salvos', 'Cadastre seus serviços e preços uma vez e monte o orçamento tocando nos botões.', '<path d="M8 12h28M8 22h28M8 32h18"/><circle cx="34" cy="32" r="4"/>'],
];

const DUVIDAS: [string, string][] = [
  ['Preciso ter CNPJ ou ser MEI?', 'Não. Basta ter uma chave Pix, que pode ser seu celular, CPF, e-mail ou chave aleatória.'],
  ['O dinheiro passa pelo Fechou?', 'Não. O Pix usa a sua chave, então o cliente paga direto para a sua conta. O Fechou não toca no valor e não cobra taxa sobre o pagamento.'],
  ['Como sei que o cliente pagou?', 'O cliente toca em "Já paguei" e você recebe o aviso. Você confere no app do banco e marca como recebido. Aí a página do cliente vira recibo.'],
  ['O cliente precisa instalar alguma coisa?', 'Não. Ele recebe o link no WhatsApp, abre no navegador do celular e paga pelo app do banco, como qualquer Pix.'],
  ['Funciona no celular?', 'Sim. Foi pensado para o celular, para você montar o orçamento na casa do cliente ou entre um serviço e outro. Dá até para pôr o Fechou na tela de início, como um app.'],
  ['Tem PDF?', 'Tem. O orçamento e o recibo saem em PDF, com o valor por extenso, para enviar ou imprimir.'],
  ['E se eu não gostar?', 'Durante o teste é grátis e sem cartão. É só parar de usar.'],
];

// QR Code decorativo do celular de exemplo (não é um Pix de verdade). Sempre o mesmo desenho.
function qrFalso() {
  let s = 7;
  let d = '';
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const canto = (x: number, y: number) => (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 25; x++) {
      let on: boolean;
      if (canto(x, y)) {
        const a = x > 17 ? x - 18 : x;
        const b = y > 17 ? y - 18 : y;
        on = a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5);
      } else on = r() > 0.52;
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
}

export default async function Inicio() {
  if (await usuarioAtual()) redirect('/painel');
  return (
    <div className="lp">
      <header className="lp-hero lp-band">
        <div className="lp-wrap">
          <div className="lp-bar">
            <span className="marca"><span className="marca-f" aria-hidden="true">F.</span>Fechou</span>
            <nav aria-label="Seções">
              <a href="#como">Como funciona</a>
              <a href="#precos">Preços</a>
              <a href="#duvidas">Dúvidas</a>
              <Link href="/entrar?entrar=1" className="lp-entrar">Entrar</Link>
            </nav>
          </div>
          <div className="lp-hg">
            <div className="lp-hero-txt">
              <h1>Orçamento com Pix, pronto em 1 minuto.</h1>
              <p className="lp-lead">Monte no celular, mande o link pelo WhatsApp e o cliente aprova e paga com Pix, direto na sua conta. Feito para eletricista, pintor, encanador, diarista, técnico e quem mais vive de serviço.</p>
              <div className="lp-ctas">
                <Link className="lp-btn" href="/entrar">Criar conta grátis</Link>
                <a className="lp-btn lp-lt" href="#como">Ver como funciona</a>
              </div>
              <p className="lp-pro">Grátis durante o teste. Sem cartão de crédito.</p>
            </div>
            <div>
              <div className="lp-stage" role="img" aria-label="Ilustração: celular com um orçamento e o QR Code Pix, e a mensagem de pagamento recebido">
                <div className="lp-bub2" aria-hidden="true">Pix recebido<i>+ R$ 107,67</i></div>
                <div className="lp-phone" aria-hidden="true">
                  <div className="lp-scr">
                    <div className="lp-tb" />
                    <div className="lp-doc">
                      <div className="lp-dh"><div className="lp-mk">JP</div><div><b>João Pereira</b><span>Eletricista · São Paulo</span></div><div className="lp-n">Orçamento<br /><span>nº 0007</span></div></div>
                      <table className="lp-dt"><tbody>
                        <tr><td>Troca de tomadas (6)</td><td>R$ 210,00</td></tr>
                        <tr><td>Instalação de chuveiro</td><td>R$ 120,00</td></tr>
                        <tr><td>Disjuntor 40 A</td><td>R$ 48,90</td></tr>
                      </tbody></table>
                      <div className="lp-tt"><span>Total com desconto</span><b>R$ 358,90</b></div>
                      <div className="lp-qr"><svg viewBox="0 0 25 25" shapeRendering="crispEdges"><path d={qrFalso()} fill="#111" /></svg><div><b>Pague o sinal com Pix: R$ 107,67</b><span>Aponte a câmera do app do banco.</span></div></div>
                    </div>
                  </div>
                </div>
                <div className="lp-bub" aria-hidden="true">Olá Mariana! Segue o orçamento nº 0007, <b>total de R$ 358,90</b>. Por este link você aprova e paga o sinal com Pix.<small>09:14 ✓✓</small></div>
              </div>
              <p className="lp-ex">Exemplo ilustrativo</p>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-band lp-sec" id="como">
          <div className="lp-wrap">
            <h2>Do pedido ao dinheiro na conta, sem papelada.</h2>
            <p className="lp-sub">Chega de orçamento em texto solto, conta de cabeça e cliente que some depois do serviço.</p>
            <ol className="lp-steps">
              <li><div className="lp-k">Monte</div><p>Toque nos seus serviços de sempre e ajuste quantidade, desconto e sinal. O total e o PDF saem prontos.</p><span className="lp-tm">1 minuto</span></li>
              <li><div className="lp-k">Envie</div><p>Um botão abre o WhatsApp do cliente com o resumo e o link. Ele aprova pelo celular, sem instalar nada.</p><span className="lp-tm">1 toque</span></li>
              <li><div className="lp-k">Receba</div><p>O Pix já leva o valor certo: o sinal para confirmar e o restante no fim. O dinheiro cai direto na sua conta.</p><span className="lp-tm">Na hora</span></li>
            </ol>
          </div>
        </section>

        <section className="lp-band lp-sec lp-vs">
          <div className="lp-wrap">
            <h2>O cliente fecha mais rápido quando o orçamento parece de empresa.</h2>
            <div className="lp-cmp">
              <div className="lp-chat">
                <h3>Como costuma ser</h3>
                <div className="lp-msg lp-in">Oi, quanto fica pra trocar as tomadas e o chuveiro?</div>
                <div className="lp-msg">uns 380 mais ou menos, material incluso. qualquer coisa me chama</div>
                <div className="lp-msg lp-in">Vou ver e te falo</div>
                <p className="lp-lost">Sem total claro, sem prazo, sem forma de pagar. <strong>E o cliente esfria.</strong></p>
              </div>
              <div className="lp-chat">
                <h3>Com o Fechou</h3>
                <div className="lp-msg lp-in">Oi, quanto fica pra trocar as tomadas e o chuveiro?</div>
                <div className="lp-msg">Olá Mariana! Segue o orçamento nº 0007 de João Pereira, <b>no total de R$ 358,90</b>. Por este link você vê os detalhes, aprova e paga com Pix:{'\n'}<u>fechou-pi.vercel.app/o/…</u></div>
                <div className="lp-pill">Itens, total, data do serviço e Pix</div>
                <p className="lp-lost">Tudo por escrito, com data e Pix. <strong>É só aprovar e pagar.</strong></p>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-band lp-sec">
          <div className="lp-wrap">
            <h2>Tudo que um autônomo precisa para cobrar direito.</h2>
            <div className="lp-feats">
              {RECURSOS.map(([t, d, svg]) => (
                <div key={t}>
                  <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-band lp-sec lp-price" id="precos">
          <div className="lp-wrap">
            <h2>Comece grátis. Pague só quando valer a pena.</h2>
            <p className="lp-sub">O Fechou não cobra taxa sobre os seus Pix: o dinheiro vai direto do cliente para a sua conta.</p>
            <div className="lp-plans">
              <div className="lp-plan">
                <h3>Grátis</h3>
                <div className="lp-v">R$ 0</div>
                <p>Para começar e testar com os seus clientes.</p>
                <ul><li>5 orçamentos por mês</li><li>Pix com o valor certo</li><li>Envio pelo WhatsApp e PDF</li><li>Recibo quando o cliente paga</li></ul>
              </div>
              <div className="lp-plan lp-hi">
                <span className="lp-tag">Recomendado</span>
                <h3>Pro</h3>
                <div className="lp-v">R$ 19,90<small> por mês</small></div>
                <p>Para quem manda orçamento toda semana.</p>
                <ul><li>Orçamentos ilimitados</li><li>Sinal de entrada e lembrete de cobrança</li><li>Agenda de serviços</li><li>Ganhos por mês e planilha</li><li>Avisos no celular</li></ul>
              </div>
            </div>
            <p className="lp-note">Durante o teste, todos os recursos são liberados de graça. Os preços podem mudar até o lançamento.</p>
          </div>
        </section>

        <section className="lp-band lp-sec" id="duvidas">
          <div className="lp-wrap lp-faq">
            <div><h2>Dúvidas comuns</h2><p className="lp-sub">Testar é o jeito mais rápido de tirar a dúvida: criar a conta leva 30 segundos.</p></div>
            <div>
              {DUVIDAS.map(([q, a], i) => (
                <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-band lp-sec lp-end">
          <div className="lp-wrap">
            <h2>Mande seu primeiro orçamento hoje.</h2>
            <p className="lp-lead">Crie a conta, cadastre sua chave Pix e mande um orçamento de teste para o seu próprio WhatsApp.</p>
            <div className="lp-ctas">
              <Link className="lp-btn" href="/entrar">Criar conta grátis</Link>
              <Link className="lp-btn lp-lt" href="/entrar?entrar=1">Já tenho conta</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-band lp-foot"><div className="lp-wrap"><span>Fechou: orçamentos com Pix para autônomos.</span><span>Pix é uma marca do Banco Central do Brasil.</span></div></footer>
    </div>
  );
}

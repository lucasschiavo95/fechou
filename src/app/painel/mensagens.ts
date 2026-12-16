import { dinheiro } from '@/lib/format';
import { devido, etapa, linkWhats, numero, primeiroNome, totais, valorSinal, type Orcamento, type Perfil } from '@/lib/orc';

// Mensagem que o prestador manda ao cliente, adequada à fase do orçamento.
// `atualizado`: o profissional editou depois que o cliente já tinha visto (por exemplo, depois de um pedido de mudança).
export function mensagemEnvio(o: Orcamento, u: Pick<Perfil, 'nome'>, link: string, atualizado = false) {
  const nome = primeiroNome(o.cliente);
  const oi = `Olá${nome ? ' ' + nome : ''}!`;
  const de = u.nome ? ` de ${u.nome}` : '';
  const { total } = totais(o);
  const e = etapa(o);
  let texto: string;
  let rotulo: string;
  if (o.status === 'pago') {
    rotulo = 'Enviar recibo';
    texto = `${oi} Obrigado pelo pagamento de ${dinheiro(total)} do orçamento nº ${numero(o.numero)}. Seu recibo está aqui, dá para baixar em PDF:\n${link}`;
  } else if (o.status === 'aprovado' && e === 'sinal') {
    rotulo = 'Cobrar sinal';
    texto = `${oi} Para confirmar o serviço do orçamento nº ${numero(o.numero)}, falta só o sinal de ${dinheiro(valorSinal(o))}. O Pix está aqui:\n${link}`;
  } else if (o.status === 'aprovado') {
    rotulo = 'Cobrar';
    texto = `${oi} Passando para lembrar do pagamento ${e === 'restante' ? 'do restante ' : ''}do orçamento nº ${numero(o.numero)}: ${dinheiro(devido(o))}. O Pix está aqui:\n${link}`;
  } else if (o.status === 'ajuste') {
    rotulo = 'Responder';
    texto = `${oi} Recebi seu pedido sobre o orçamento nº ${numero(o.numero)}. `;
  } else if (o.visto_em && atualizado) {
    rotulo = 'Enviar';
    texto = `${oi} Atualizei o orçamento nº ${numero(o.numero)}, agora no total de ${dinheiro(total)}. Se estiver tudo certo, é só tocar em "Aprovar":\n${link}`;
  } else if (o.visto_em) {
    rotulo = 'Lembrar';
    texto = `${oi} Conseguiu ver o orçamento nº ${numero(o.numero)}${de}? Se estiver tudo certo, é só tocar em "Aprovar":\n${link}`;
  } else {
    rotulo = 'Enviar';
    texto = `${oi} Segue o orçamento nº ${numero(o.numero)}${de}, no total de ${dinheiro(total)}. Por este link você vê os detalhes, aprova e paga com Pix:\n${link}`;
  }
  return { href: linkWhats(o.tel, texto), rotulo, texto };
}

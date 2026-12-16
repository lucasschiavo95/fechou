# Fechou

Orçamento com Pix para quem trabalha por conta própria.

O profissional monta o orçamento e manda um link pelo WhatsApp. O cliente abre o link no celular, sem criar conta. Ele pode aprovar, pedir um ajuste ou pagar com Pix (QR Code ou copia e cola). O profissional acompanha tudo no painel: quem abriu, quem aprovou e quem avisou que pagou.

## O que já funciona

- Conta com e-mail e senha, com "Esqueci minha senha" por e-mail.
- Perfil com nome, profissão, cidade, WhatsApp, chave Pix e cor da marca.
- **Chave Pix conferida:**
  - celular com DDD e o 9;
  - CPF e CNPJ pelos dígitos verificadores, inclusive o CNPJ com letras;
  - e-mail;
  - chave aleatória.

  Se o tipo escolhido não bate com a chave, o app sugere o tipo certo. Depois de salvar, aparece um Pix de teste de R$ 1,00 para a pessoa pagar a si mesma e conferir.
- Orçamento com itens, desconto, sinal de entrada (20% a 100%), data e endereço do serviço, validade e observações.
- **Catálogo de serviços** (aba Serviços):
  - cadastra os serviços de sempre, com o preço;
  - quem está começando pode usar uma lista de exemplo da profissão (eletricista, encanador, pintor, diarista, beleza, montador, ar-condicionado, informática, pedreiro, jardineiro ou uma lista geral);
  - no orçamento, os serviços aparecem como botões: um toque adiciona o item com o preço, e tocar de novo soma 1 na quantidade;
  - os mais usados aparecem primeiro;
  - itens digitados à mão podem ser guardados no catálogo com um toque.
- **Link do cliente** (`/o/<token>`):
  - mostra o orçamento;
  - tem os botões "Aprovar" e "Quero mudar alguma coisa";
  - gera o Pix com o valor certo: primeiro o sinal, depois o restante;
  - tem o botão "Já paguei";
  - vira recibo quando o orçamento está pago;
  - tem os botões para baixar o PDF.
- **PDF** (`/o/<token>/pdf`), que o profissional e o cliente podem baixar:
  - **orçamento:** itens, totais, sinal, validade e o QR Code do Pix do valor que falta;
  - **recibo do sinal:** quando o sinal foi recebido;
  - **recibo:** quando está pago, com o valor por extenso, a cidade, a data e o espaço para a assinatura.

  Orçamentos longos viram várias páginas numeradas. Depois de pago, o botão do WhatsApp manda o recibo.
- **Painel:**
  - lista dos orçamentos com a situação de cada um;
  - totais a receber;
  - botão do WhatsApp com a mensagem pronta (enviar, lembrar, cobrar o sinal ou cobrar);
  - histórico de cada orçamento;
  - quanto entrou no mês, com link para o faturamento.
- **Agenda** (aba Agenda), com os serviços que têm data marcada no orçamento:
  - os próximos 7 dias numa tira e os serviços agrupados por dia, com hora, endereço (com link para o mapa), itens e situação do pagamento;
  - botão "Confirmar no WhatsApp" com a mensagem pronta; o app anota que a confirmação foi mandada e, se a data mudar, ela volta a ficar pendente;
  - "Pôr na agenda do celular": baixa um arquivo .ics, com lembrete 1 hora antes, que abre no Google Agenda e no calendário do iPhone;
  - aprovados ainda sem data e serviços dos últimos 60 dias que já passaram sem pagamento, com botão de cobrar;
  - no editor, um aviso quando já existe outro serviço no mesmo dia;
  - depois de aprovar, o cliente também pode pôr o serviço na agenda dele.
- **Faturamento por mês** (`/painel/faturamento`):
  - quanto entrou em cada mês, contando o sinal na data em que foi marcado como recebido e o resto na data em que foi marcado como pago (horário de Brasília);
  - comparação com o mês anterior, total do ano e quanto falta receber;
  - gráfico de colunas, em que passar o mouse ou o teclado mostra o valor;
  - tabela mês a mês, com orçamentos feitos e aprovados;
  - anos anteriores, quando houver;
  - planilha CSV do ano com cada pagamento, que abre no Excel e no Google Planilhas.
- Quem visualiza o link:
  - a prévia do WhatsApp e o próprio dono não contam como "cliente abriu";
  - se o orçamento for editado depois de aprovado, o cliente precisa aprovar de novo.
- Cada usuário só vê os próprios orçamentos. Um link inválido dá 404.
- **Limite de tentativas** (guardado no banco, funciona com vários servidores):
  - login: 5 senhas erradas por e-mail e 30 tentativas por aparelho a cada 15 minutos;
  - criar conta: 10 por aparelho por hora;
  - "Esqueci minha senha": 3 e-mails por conta e 10 pedidos por aparelho por hora;
  - link do cliente: 5 pedidos de ajuste por hora; "Já paguei" não repete em 10 minutos e vai no máximo 5 vezes por dia.
- Trocar a senha desconecta a conta em todos os outros aparelhos.
- **Avisos ao profissional** quando o cliente abre o link (só a primeira vez), aprova, pede ajuste ou avisa que pagou:
  - por e-mail, que pode ser desligado em Meus dados;
  - por notificação no celular ou no computador, ligada aparelho por aparelho em Meus dados. No iPhone, a pessoa primeiro adiciona o Fechou à tela de início.

  O aviso sai depois que a página do cliente responde, sem deixá-la lenta. Tocar no aviso abre o orçamento. Em Meus dados há um botão para mandar um aviso de teste.

## Rodar no seu computador

Você precisa do Node 20 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abra http://localhost:3000. Sem `DATABASE_URL`, o app usa um Postgres embutido (PGlite) salvo na pasta `.data/`. Não precisa instalar banco nenhum.

Sem `RESEND_API_KEY`, o e-mail de "Esqueci minha senha" não é enviado: ele aparece no terminal onde o `npm run dev` está rodando, com o link.

Outros comandos:

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run build
```

## Colocar no ar (grátis para começar)

1. **Banco de dados:** crie um projeto no [Neon](https://neon.tech) ou no [Supabase](https://supabase.com) e copie a *connection string* do Postgres (começa com `postgres://`). As tabelas são criadas sozinhas no primeiro acesso.
2. **Segredo da sessão:** gere um texto aleatório. Pode ser com o comando abaixo ou com qualquer gerador de senha de 32 caracteres ou mais.

   ```bash
   openssl rand -base64 32
   ```

3. **E-mail:** crie uma conta no [Resend](https://resend.com) (grátis até 3 mil e-mails por mês) e gere uma API key. Ele serve para o "Esqueci minha senha". Enquanto você não confirmar um domínio seu lá, o Resend só entrega para o e-mail da própria conta Resend. Confirme o domínio antes de abrir para outras pessoas.
4. **Hospedagem:** na [Vercel](https://vercel.com), importe este repositório do GitHub. Em *Environment Variables*, crie:
   - `DATABASE_URL`: a connection string do passo 1;
   - `SESSION_SECRET`: o texto do passo 2;
   - `RESEND_API_KEY`: a chave do passo 3;
   - `EMAIL_REMETENTE`: quem envia, como `Fechou <nao-responda@seudominio.com.br>`, no domínio confirmado no Resend;
   - `APP_URL` (opcional): o endereço do site, como `https://fechou.com.br`. Na Vercel, sem ela, o app usa o endereço de produção do projeto;
   - `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`: as chaves das notificações no celular. Gere uma vez com o comando abaixo e não troque depois, senão os aparelhos inscritos param de receber.

     ```bash
     npm run vapid
     ```

   - `VAPID_SUBJECT` (opcional): um contato para os serviços de notificação, como `mailto:voce@seudominio.com.br`. Sem ela, o app usa o endereço do site.
5. Clique em *Deploy*. O endereço que a Vercel der (ou um domínio seu) é o que vai aparecer nos links enviados aos clientes.

### Banco de dados com versões

As mudanças no banco ficam em `src/lib/schema.ts`, numa lista em ordem. Ao subir, o servidor aplica só as que ainda faltam e anota cada uma na tabela `migracoes`. Para mudar o banco, acrescente uma versão no fim da lista. Nunca edite uma versão que já foi ao ar.

O arquivo `.env.example` mostra as variáveis. Para testar localmente com um banco real, copie-o para `.env.local` e preencha.

## Limites desta versão

- O PDF usa as fontes padrão do PDF (Helvetica): acentos do português saem certos, mas emoji somem e letras de outros alfabetos viram "?".
- **O pagamento não é confirmado automaticamente.** O Pix é estático: o cliente avisa que pagou e o profissional confere no app do banco antes de marcar como pago. Para confirmar sozinho, é preciso integrar um provedor de Pix com webhook (Mercado Pago, Efí, Asaas etc.).
- O limite de tentativas por aparelho usa o IP que a hospedagem informa. Na Vercel, esse IP é confiável. Em outra hospedagem, confira se o cabeçalho `x-forwarded-for` não pode ser falsificado.
- Ainda não dá para trocar a senha pelo painel, só por "Esqueci minha senha".
- Ainda não dá para escolher quais avisos receber: é tudo ou nada, por e-mail e por aparelho.
- Na agenda, todo serviço vale 2 horas no arquivo do calendário, e não há lembrete automático para o profissional na véspera (precisaria de uma tarefa agendada no servidor).
- Ainda falta trazer do protótipo o envio de logo.

## Como o código está organizado

- `src/app/entrar`: login e criação de conta.
- `src/app/recuperar`: "Esqueci minha senha" e a página que cria a senha nova.
- `public/sw.js`: o service worker que mostra as notificações. `src/app/manifest.ts` permite instalar o app na tela de início.
- `src/app/painel`: área do profissional (lista, editor de orçamento, catálogo de serviços, agenda, faturamento, perfil) e as ações no servidor.
- `src/app/o/[token]`: a página pública que o cliente abre.
- `src/lib`:
  - banco (`db.ts`, `schema.ts`, `dados.ts`);
  - sessão (`auth.ts`), limite de tentativas (`limite.ts`), e-mail (`email.ts`) e avisos (`avisos.ts`);
  - Pix (`pix.ts`, com testes);
  - regras do orçamento (`orc.ts`), cobrança e documentos (`cobranca.ts`), catálogo (`servicos.ts`, `exemplos.ts`);
  - faturamento (`faturamento.ts`, com testes) e agenda (`agenda.ts`, com testes);
  - PDF (`pdf.ts`, com pdfkit) e valor por extenso (`extenso.ts`, com testes);
  - formatação (`format.ts`).

Feito com Next.js 15, React 19, Postgres (`pg` em produção, PGlite localmente) e `jose` para a sessão.

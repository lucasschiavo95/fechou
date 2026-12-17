# Fechou

Orçamento com Pix para quem trabalha por conta própria.

O profissional monta o orçamento e manda um link pelo WhatsApp. O cliente abre o link no celular, sem criar conta. Ele pode aprovar, pedir um ajuste ou pagar com Pix (QR Code ou copia e cola). O profissional acompanha tudo no painel: quem abriu, quem aprovou e quem avisou que pagou.

## O que já funciona

- Conta com e-mail e senha, com "Esqueci minha senha" por e-mail.
- **Primeiro acesso guiado** (`/painel/comecar`), em 3 passos que dá para pular com "Fazer depois":
  1. o negócio: nome, profissão (com sugestões), WhatsApp e cidade;
  2. o Pix: tipo da chave em botões, conferência enquanto digita e um Pix de teste de R$ 1,00 para copiar;
  3. o resumo, com a opção de já pôr a lista de serviços de exemplo da profissão e abrir o primeiro orçamento.
- Perfil com nome, profissão, cidade, WhatsApp, chave Pix e cor da marca.
- **Chave Pix conferida:**
  - celular com DDD e o 9;
  - CPF e CNPJ pelos dígitos verificadores, inclusive o CNPJ com letras;
  - e-mail;
  - chave aleatória.

  Se o tipo escolhido não bate com a chave, o app sugere o tipo certo. Depois de salvar, aparece um Pix de teste de R$ 1,00 para a pessoa pagar a si mesma e conferir.
- **Editor de orçamento** (`/painel/orcamento/novo` e `/painel/orcamento/<id>/editar`):
  - cada item é um cartão com descrição, − e + para a quantidade, valor e subtotal;
  - sinal (20% a 100%), data, endereço, desconto, validade e observações ficam em "Mais detalhes", com um resumo do que foi preenchido;
  - total e "Salvar e enviar" ficam presos embaixo da tela;
  - no Android, o nome e o WhatsApp do cliente podem vir dos contatos.
- **Tela do orçamento** (`/painel/orcamento/<id>`), que abre depois de salvar:
  - uma frase com o que fazer agora (mandar, lembrar, responder um pedido de mudança, conferir um pagamento, cobrar, mandar o recibo);
  - o andamento em passos (criado, abriu, aprovou, sinal, pago);
  - a mensagem que vai no WhatsApp e um botão grande para mandar;
  - Pagamento, Serviço, PDF, Histórico e Mais opções em seções que abrem e fecham.
- **Catálogo de serviços** (Meus serviços, no círculo com as iniciais):
  - cadastra os serviços de sempre, com o preço;
  - quem está começando pode usar uma lista de exemplo da profissão (eletricista, encanador, pintor, diarista, beleza, montador, ar-condicionado, informática, pedreiro, jardineiro ou uma lista geral);
  - no orçamento, os serviços aparecem como botões: um toque adiciona o item com o preço, e tocar de novo soma 1 na quantidade;
  - os mais usados aparecem primeiro;
  - itens digitados à mão podem ser guardados no catálogo com um toque.
- **Link do cliente** (`/o/<token>`):
  - mostra o orçamento;
  - mostra primeiro um resumo (total, sinal e data) e o botão "Aprovar" preso embaixo da tela; também dá para "Pedir uma mudança";
  - o Pix aparece só depois de aprovar, com o valor certo: primeiro o sinal, depois o restante;
  - no celular, o principal é "Copiar código Pix", com três passos, e o QR Code fica em "Pagar por outro aparelho"; no computador, o QR Code aparece direto;
  - tem o botão "Já paguei";
  - vira recibo quando o orçamento está pago;
  - tem os botões para baixar o PDF.
- **PDF** (`/o/<token>/pdf`), que o profissional e o cliente podem baixar:
  - **orçamento:** itens, totais, sinal, validade e o QR Code do Pix do valor que falta;
  - **recibo do sinal:** quando o sinal foi recebido;
  - **recibo:** quando está pago, com o valor por extenso, a cidade, a data e o espaço para a assinatura.

  Orçamentos longos viram várias páginas numeradas. Depois de pago, o botão do WhatsApp manda o recibo.
- **Início** (`/painel`):
  - o que resolver agora, do mais urgente para o menos: cliente avisou que pagou, pediu mudança, serviço de hoje ou amanhã para confirmar, serviço que já passou sem pagar, sinal atrasado, orçamento que o cliente não abriu ou abriu e não respondeu; cada um com um botão para resolver ali;
  - "Recebi o sinal" e "Marcar como pago" confirmam sem recarregar, com "Desfazer";
  - a receber e recebido no mês, com link para Ganhos;
  - lista dos orçamentos com filtros (Todos, Esperando, Aprovados, Pagos) e a situação com ícone.
- **Menu:** no computador, abas no topo; no celular, embaixo (Início, Agenda, + novo orçamento, Orçamentos e Ganhos). O Início mostra o que resolver e os últimos orçamentos; a lista completa, com filtros, fica em Orçamentos. Meus serviços, Meus dados e Sair ficam no círculo com as iniciais.
- **Avisos no celular:** o primeiro acesso oferece ligar as notificações, e o Início lembra enquanto estiverem desligadas (com "Agora não" para dispensar).
- **Agenda** (aba Agenda), com os serviços que têm data marcada no orçamento:
  - os próximos 7 dias numa tira e os serviços agrupados por dia, com hora, endereço (com link para o mapa), itens e situação do pagamento;
  - botão "Confirmar no WhatsApp" com a mensagem pronta; o app anota que a confirmação foi mandada e, se a data mudar, ela volta a ficar pendente;
  - "Pôr na agenda do celular": baixa um arquivo .ics, com lembrete 1 hora antes, que abre no Google Agenda e no calendário do iPhone;
  - aprovados ainda sem data e serviços dos últimos 60 dias que já passaram sem pagamento, com botão de cobrar;
  - no editor, um aviso quando já existe outro serviço no mesmo dia;
  - depois de aprovar, o cliente também pode pôr o serviço na agenda dele.
- **Ganhos por mês** (`/painel/faturamento`):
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

## Colocar no ar

O jeito mais simples é a Vercel (hospedagem) com o Neon (banco Postgres), os dois criados pelo painel da Vercel. Não precisa configurar nenhum segredo: na primeira vez, o app cria sozinho o segredo da sessão e as chaves das notificações e guarda no banco.

1. **Conta:** entre em [vercel.com](https://vercel.com) e crie uma conta com o GitHub.
2. **Projeto:** clique em *Add New… → Project*, escolha o repositório `fechou` e clique em *Deploy*. Não precisa mudar nada. O site sobe, mas ainda sem banco: as páginas mostram "Algo deu errado" até o passo 4.
3. **Banco:** no projeto, abra *Storage → Create Database → Neon*. Escolha o plano grátis e a região **São Paulo** (o servidor do app já está em São Paulo, no `vercel.json`). Ligue o banco ao projeto nos três ambientes. Isso cria a variável `DATABASE_URL` sozinho.
4. **Publicar de novo:** em *Deployments*, abra o último, clique em *⋯ → Redeploy*. As tabelas são criadas no primeiro acesso.
5. **Conferir:** abra o endereço que a Vercel mostrou com `/saude` no fim (algo como `fechou-xxxx.vercel.app/saude`). Essa página diz se o banco está ligado e, se não estiver, o que falta fazer. Não mostra senhas nem dados.
6. **Testar:** abra o endereço sem o `/saude`, crie sua conta, cadastre a chave Pix e mande um orçamento de teste para o seu próprio WhatsApp.

Se o banco ficar em outra região, troque `gru1` no `vercel.json` pela região da Vercel mais próxima dele (por exemplo `iad1` para a costa leste dos EUA). Banco e servidor longe um do outro deixam cada página mais lenta.

**Plano da Vercel:** o plano grátis (Hobby) é para uso pessoal, sem fins comerciais. Serve para testar e mostrar para os primeiros profissionais. Quando começar a cobrar a assinatura, passe o projeto para o plano Pro.

### Depois, quando quiser

- **E-mail** (para "Esqueci minha senha" e os avisos por e-mail): crie uma conta no [Resend](https://resend.com) (grátis até 3 mil e-mails por mês), confirme lá um domínio seu e crie em *Settings → Environment Variables* da Vercel:
  - `RESEND_API_KEY`: a chave do Resend;
  - `EMAIL_REMETENTE`: quem envia, como `Fechou <nao-responda@seudominio.com.br>`.

  Sem isso o app funciona, mas "Esqueci minha senha" não manda o e-mail e os avisos saem só como notificação no aparelho.
- **Domínio próprio** (como `fechou.com.br`): em *Settings → Domains*. Depois crie `APP_URL` com esse endereço, para os links dos e-mails usarem o domínio.
- **Segredos fixos** (opcional): `SESSION_SECRET`, `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` substituem os que o app guarda no banco. Trocar `SESSION_SECRET` desconecta todo mundo; trocar as chaves VAPID faz os aparelhos inscritos pararem de receber avisos.
- Depois de mudar uma variável, publique de novo (*Redeploy*).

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
- `src/app/painel`: área do profissional (início, primeiro acesso, editor e tela do orçamento, catálogo de serviços, agenda, ganhos, perfil) e as ações no servidor.
- `src/app/o/[token]`: a página pública que o cliente abre.
- `src/lib`:
  - banco (`db.ts`, `schema.ts`, `dados.ts`);
  - sessão (`auth.ts`), segredos que o app cria e guarda no banco (`config.ts`), limite de tentativas (`limite.ts`), e-mail (`email.ts`) e avisos (`avisos.ts`);
  - Pix (`pix.ts`, com testes);
  - regras do orçamento (`orc.ts`), o que fazer agora e a situação de cada orçamento (`pendencias.ts`, com testes), cobrança e documentos (`cobranca.ts`), catálogo (`servicos.ts`, `exemplos.ts`);
  - faturamento (`faturamento.ts`, com testes) e agenda (`agenda.ts`, com testes);
  - PDF (`pdf.ts`, com pdfkit) e valor por extenso (`extenso.ts`, com testes);
  - formatação (`format.ts`).

Feito com Next.js 15, React 19, Postgres (`pg` em produção, PGlite localmente) e `jose` para a sessão.

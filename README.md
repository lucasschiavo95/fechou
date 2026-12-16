# Fechou

Orçamento com Pix para quem trabalha por conta própria.

O profissional monta o orçamento e manda um link pelo WhatsApp. O cliente abre o link no celular, sem criar conta. Ele pode aprovar, pedir um ajuste ou pagar com Pix (QR Code ou copia e cola). O profissional acompanha tudo no painel: quem abriu, quem aprovou e quem avisou que pagou.

## O que já funciona

- Conta com e-mail e senha.
- Perfil com nome, profissão, cidade, WhatsApp, chave Pix e cor da marca.
- Orçamento com itens, desconto, sinal de entrada (20% a 100%), data e endereço do serviço, validade e observações.
- **Link do cliente** (`/o/<token>`):
  - mostra o orçamento;
  - tem os botões "Aprovar" e "Quero mudar alguma coisa";
  - gera o Pix com o valor certo: primeiro o sinal, depois o restante;
  - tem o botão "Já paguei";
  - vira recibo quando o orçamento está pago.
- **Painel:**
  - lista dos orçamentos com a situação de cada um;
  - totais a receber;
  - botão do WhatsApp com a mensagem pronta (enviar, lembrar, cobrar o sinal ou cobrar);
  - histórico de cada orçamento.
- Quem visualiza o link:
  - a prévia do WhatsApp e o próprio dono não contam como "cliente abriu";
  - se o orçamento for editado depois de aprovado, o cliente precisa aprovar de novo.
- Cada usuário só vê os próprios orçamentos. Um link inválido dá 404.

## Rodar no seu computador

Você precisa do Node 20 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abra http://localhost:3000. Sem `DATABASE_URL`, o app usa um Postgres embutido (PGlite) salvo na pasta `.data/`. Não precisa instalar banco nenhum.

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

3. **Hospedagem:** na [Vercel](https://vercel.com), importe este repositório do GitHub. Em *Environment Variables*, crie:
   - `DATABASE_URL`: a connection string do passo 1;
   - `SESSION_SECRET`: o texto do passo 2.
4. Clique em *Deploy*. O endereço que a Vercel der (ou um domínio seu) é o que vai aparecer nos links enviados aos clientes.

O arquivo `.env.example` mostra as variáveis. Para testar localmente com um banco real, copie-o para `.env.local` e preencha.

## Limites desta versão

- **O pagamento não é confirmado automaticamente.** O Pix é estático: o cliente avisa que pagou e o profissional confere no app do banco antes de marcar como pago. Para confirmar sozinho, é preciso integrar um provedor de Pix com webhook (Mercado Pago, Efí, Asaas etc.).
- Não há limite de tentativas no login, nem recuperação de senha.
- Ainda falta trazer do protótipo:
  - PDF do orçamento e do recibo;
  - catálogo de serviços salvos;
  - agenda;
  - faturamento por mês;
  - envio de logo.

## Como o código está organizado

- `src/app/entrar`: login e criação de conta.
- `src/app/painel`: área do profissional (lista, editor de orçamento, perfil) e as ações no servidor.
- `src/app/o/[token]`: a página pública que o cliente abre.
- `src/lib`:
  - banco (`db.ts`, `schema.ts`, `dados.ts`);
  - sessão (`auth.ts`);
  - Pix (`pix.ts`, com testes);
  - regras do orçamento (`orc.ts`);
  - formatação (`format.ts`).

Feito com Next.js 15, React 19, Postgres (`pg` em produção, PGlite localmente) e `jose` para a sessão.

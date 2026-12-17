// Versões do banco do Fechou, em ordem. Cada uma roda uma única vez, na primeira vez que o servidor sobe
// depois de ela ser adicionada. Para mudar o banco, acrescente uma versão no fim: nunca edite uma que já foi ao ar.

// Versão 1: a estrutura inicial. Usa "if not exists" porque bancos criados antes do controle de versões já a têm.
const V1 = `
create table if not exists usuarios (
  id text primary key,
  email text not null unique,
  senha_hash text not null,
  nome text not null default '',
  prof text not null default '',
  whats text not null default '',
  cidade text not null default '',
  pix_tipo text not null default 'cel',
  pix_chave text not null default '',
  pix_nome text not null default '',
  cor text not null default '#ffcc29',
  validade integer not null default 15,
  criado_em timestamptz not null default now()
);

create table if not exists orcamentos (
  id text primary key,
  usuario_id text not null references usuarios(id) on delete cascade,
  numero integer not null,
  token text not null unique,
  cliente text not null default '',
  tel text not null default '',
  itens jsonb not null default '[]',
  desconto numeric(12,2) not null default 0,
  sinal integer not null default 0,
  validade integer not null default 15,
  agenda text not null default '',
  endereco text not null default '',
  obs text not null default '',
  status text not null default 'aberto',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  visto_em timestamptz,
  aprovado_em timestamptz,
  sinal_pago_em timestamptz,
  pago_em timestamptz,
  avisou_pagamento_em timestamptz,
  unique (usuario_id, numero)
);

create index if not exists orcamentos_usuario_idx on orcamentos (usuario_id, criado_em desc);

create table if not exists eventos (
  id text primary key,
  orcamento_id text not null references orcamentos(id) on delete cascade,
  tipo text not null,
  texto text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists eventos_orcamento_idx on eventos (orcamento_id, criado_em desc);
`;

// Versão 2: limite de tentativas, recuperação de senha e sessões que podem ser derrubadas.
const V2 = `
alter table usuarios add column sessao_versao integer not null default 0;

create table tentativas (
  id bigint generated always as identity primary key,
  chave text not null,
  criado_em timestamptz not null default now()
);
create index tentativas_chave_idx on tentativas (chave, criado_em);

create table senha_tokens (
  hash text primary key,
  usuario_id text not null references usuarios(id) on delete cascade,
  expira_em timestamptz not null,
  usado_em timestamptz,
  criado_em timestamptz not null default now()
);
create index senha_tokens_usuario_idx on senha_tokens (usuario_id);
`;

// Versão 3: avisos para o profissional (por e-mail e notificação no celular).
const V3 = `
alter table usuarios add column aviso_email boolean not null default true;

create table push_inscricoes (
  endpoint text primary key,
  usuario_id text not null references usuarios(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  aparelho text not null default '',
  criado_em timestamptz not null default now()
);
create index push_inscricoes_usuario_idx on push_inscricoes (usuario_id);
`;

// Versão 4: catálogo de serviços do profissional.
const V4 = `
create table servicos (
  id text primary key,
  usuario_id text not null references usuarios(id) on delete cascade,
  nome text not null,
  preco numeric(12,2) not null default 0,
  usos integer not null default 0,
  criado_em timestamptz not null default now()
);
create unique index servicos_nome_idx on servicos (usuario_id, lower(nome));
`;

// Versão 5: agenda. Guarda quando o profissional mandou a confirmação do serviço.
const V5 = `
alter table orcamentos add column confirmado_em timestamptz;
create index orcamentos_agenda_idx on orcamentos (usuario_id, agenda) where agenda <> '';
`;

// Versão 6: segredos que o app gera sozinho (sessão e chaves das notificações).
const V6 = `
create table config (
  chave text primary key,
  valor text not null,
  criado_em timestamptz not null default now()
);
`;

// Versão 7: o verde do orçamento ficou mais escuro, para o texto branco ser legível (contraste 5,4).
const V7 = `update usuarios set cor = '#237a32' where cor = '#2f8a3b';`;

export const MIGRACOES = [V1, V2, V3, V4, V5, V6, V7];

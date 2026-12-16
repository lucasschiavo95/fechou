// Estrutura do banco do Fechou. Roda a cada início do servidor; cada comando pode rodar de novo sem estragar nada.
export const SCHEMA = `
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

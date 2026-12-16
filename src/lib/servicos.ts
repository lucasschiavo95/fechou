import 'server-only';
import { q } from './db';

export type Servico = { id: string; nome: string; preco: number; usos: number };

// Os mais usados primeiro: são os que aparecem antes no orçamento.
export async function listarServicos(usuarioId: string): Promise<Servico[]> {
  const r = await q<Servico>('select id, nome, preco, usos from servicos where usuario_id = $1 order by usos desc, lower(nome) limit 300', [usuarioId]);
  return r.map((s) => ({ ...s, preco: Number(s.preco) || 0, usos: Number(s.usos) || 0 }));
}

export async function contarUso(usuarioId: string, nomes: string[]) {
  const l = [...new Set(nomes.map((n) => n.trim().toLowerCase()).filter(Boolean))];
  if (l.length) await q('update servicos set usos = usos + 1 where usuario_id = $1 and lower(nome) = any($2::text[])', [usuarioId, l]);
}

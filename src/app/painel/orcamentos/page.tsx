import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { listarOrcamentos } from '@/lib/dados';
import { grupo, type Filtro } from '@/lib/pendencias';
import ListaOrcamentos from '../ListaOrcamentos';

export const metadata = { title: 'Orçamentos · Fechou' };

const FILTROS: [Filtro, string][] = [['todos', 'Todos'], ['esperando', 'Esperando'], ['aprovados', 'Aprovados'], ['pagos', 'Pagos']];

export default async function Orcamentos({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const u = await exigirUsuario();
  const { f } = await searchParams;
  const filtro: Filtro = FILTROS.some(([k]) => k === f) ? (f as Filtro) : 'todos';
  const agora = new Date();
  const lista = await listarOrcamentos(u.id);
  const contagem = { todos: lista.length, esperando: 0, aprovados: 0, pagos: 0 } as Record<Filtro, number>;
  for (const o of lista) { const g = grupo(o, agora); if (g) contagem[g]++; }
  const visiveis = filtro === 'todos' ? lista : lista.filter((o) => grupo(o, agora) === filtro);
  return (
    <>
      <h1>Orçamentos</h1>
      <p className="sub">{lista.length === 0 ? 'Nenhum ainda.' : lista.length === 1 ? '1 orçamento' : `${lista.length} orçamentos`}</p>
      {!lista.length ? (
        <div className="empty"><b>Nenhum orçamento ainda</b>Crie o primeiro e mande o link para o cliente aprovar.<div className="acts" style={{ justifyContent: 'center' }}><Link className="btn pri" href="/painel/orcamento/novo">Criar orçamento</Link></div></div>
      ) : (
        <>
          <nav className="filtros" aria-label="Filtrar orçamentos" style={{ marginTop: 16 }}>
            {FILTROS.map(([k, r]) => (
              <Link key={k} href={k === 'todos' ? '/painel/orcamentos' : `/painel/orcamentos?f=${k}`} aria-current={filtro === k ? 'page' : undefined} scroll={false}>
                {r}{k !== 'todos' && contagem[k] > 0 && <b> {contagem[k]}</b>}
              </Link>
            ))}
          </nav>
          {!visiveis.length ? <p className="note">Nenhum orçamento aqui.</p> : <ListaOrcamentos lista={visiveis} agora={agora} />}
        </>
      )}
    </>
  );
}

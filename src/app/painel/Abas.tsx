'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Nome completo no computador e nome curto no celular, para as abas caberem.
const ABAS = [
  ['/painel/orcamento/novo', 'Novo orçamento', 'Novo'],
  ['/painel', 'Meus orçamentos', 'Orçamentos'],
  ['/painel/agenda', 'Agenda', 'Agenda'],
  ['/painel/servicos', 'Serviços', 'Serviços'],
  ['/painel/perfil', 'Meus dados', 'Dados'],
] as const;

export default function Abas() {
  const p = usePathname();
  const ativa = (h: string) => (h === '/painel' ? p === '/painel' || p.startsWith('/painel/faturamento') || (p.startsWith('/painel/orcamento/') && !p.endsWith('/novo')) : p.startsWith(h));
  return (
    <nav aria-label="Seções">
      {ABAS.map(([h, t, curto]) => (
        <Link key={h} href={h} aria-current={ativa(h) ? 'page' : undefined}>
          <span className="longo">{t}</span>
          <span className="curto" aria-hidden="true">{curto}</span>
        </Link>
      ))}
    </nav>
  );
}

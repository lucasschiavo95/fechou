'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';

// No computador, abas no topo. No celular, as mesmas abas vão para baixo, ao alcance do polegar, com o + no meio.
const ABAS = [
  ['/painel', 'Início', 'inicio'],
  ['/painel/agenda', 'Agenda', 'agenda'],
  ['/painel/orcamento/novo', 'Novo orçamento', 'mais'],
  ['/painel/servicos', 'Serviços', 'servicos'],
  ['/painel/faturamento', 'Ganhos', 'ganhos'],
] as const;

export default function Abas() {
  const p = usePathname();
  const ativa = (h: string) =>
    h === '/painel' ? p === '/painel' || (p.startsWith('/painel/orcamento/') && !p.endsWith('/novo')) : p.startsWith(h);
  return (
    <nav aria-label="Seções" className="abas">
      {ABAS.map(([h, t, ico]) => (
        <Link key={h} href={h} className={ico === 'mais' ? 'novo' : undefined} aria-current={ativa(h) ? 'page' : undefined}>
          <Icone nome={ico} tam={ico === 'mais' ? 26 : 22} traco={ico === 'mais' ? 2.6 : 2} />
          <span>{t}</span>
        </Link>
      ))}
    </nav>
  );
}

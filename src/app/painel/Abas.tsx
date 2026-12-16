'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ABAS = [
  ['/painel/orcamento/novo', 'Novo orçamento'],
  ['/painel', 'Meus orçamentos'],
  ['/painel/perfil', 'Meus dados'],
] as const;

export default function Abas() {
  const p = usePathname();
  const ativa = (h: string) => (h === '/painel' ? p === '/painel' || (p.startsWith('/painel/orcamento/') && !p.endsWith('/novo')) : p.startsWith(h));
  return (
    <nav aria-label="Seções">
      {ABAS.map(([h, t]) => (
        <Link key={h} href={h} aria-current={ativa(h) ? 'page' : undefined}>{t}</Link>
      ))}
    </nav>
  );
}

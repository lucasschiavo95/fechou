'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import EscolherTema from '@/components/Tema';

// Círculo com as iniciais: abre Meus serviços, Meus dados, a aparência e Sair. Fecha ao trocar de página, ao tocar fora ou com Esc.
export default function Conta({ iniciais, nome, sair }: { iniciais: string; nome: string; sair: () => Promise<void> }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const p = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [p]);
  // Ao entrar no painel (vindo do login, por exemplo), começa do topo, e não da altura em que a outra página estava.
  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => {
    const fora = (e: Event) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current?.open) { ref.current.open = false; ref.current.querySelector('summary')?.focus(); } };
    document.addEventListener('click', fora);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', fora); document.removeEventListener('keydown', esc); };
  }, []);
  return (
    <details className="conta" ref={ref}>
      <summary aria-label="Conta: meus dados, aparência e sair">{iniciais || '?'}</summary>
      <div className="conta-menu">
        {nome && <p>{nome}</p>}
        <Link href="/painel/servicos" aria-current={p.startsWith('/painel/servicos') ? 'page' : undefined}>Meus serviços</Link>
        <Link href="/painel/perfil" aria-current={p.startsWith('/painel/perfil') ? 'page' : undefined}>Meus dados</Link>
        <EscolherTema />
        <form action={sair}><button>Sair</button></form>
      </div>
    </details>
  );
}

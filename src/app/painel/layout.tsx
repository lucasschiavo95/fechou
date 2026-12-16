import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { sair } from './acoes';
import Abas from './Abas';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  await exigirUsuario();
  return (
    <>
      <header className="top band">
        <div className="wrap">
          <Link href="/painel" className="marca">Fechou</Link>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <Abas />
            <form action={sair}><button>Sair</button></form>
          </div>
        </div>
      </header>
      <main className="band"><div className="wrap">{children}</div></main>
    </>
  );
}

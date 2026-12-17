import Marca from '@/components/Marca';
import type { Metadata } from 'next';
import Link from 'next/link';
import { tokenValido } from '../acoes';
import NovaSenha from './NovaSenha';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Criar senha nova · Fechou', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function Redefinir({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valido = await tokenValido(token);
  return (
    <>
      <header className="top band"><div className="wrap"><Marca /></div></header>
      <main className="band">
        <div className="wrap" style={{ maxWidth: 520 }}>
          {valido ? (
            <NovaSenha token={token} />
          ) : (
            <div className="card">
              <h2>Link vencido</h2>
              <p className="sub">Este link já foi usado ou passou de 1 hora. Peça outro e use o mais recente.</p>
              <div className="acts"><Link className="btn pri" href="/recuperar">Pedir link novo</Link></div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

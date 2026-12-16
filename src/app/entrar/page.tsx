import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/auth';
import Formularios from './Formularios';

export const metadata = { title: 'Entrar · Fechou' };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ entrar?: string }> }) {
  const { entrar } = await searchParams;
  if (await usuarioAtual()) redirect('/painel');
  return (
    <>
      <header className="top band" style={{ paddingBottom: 28 }}>
        <div className="wrap" style={{ display: 'block' }}>
          <span className="marca">Fechou</span>
          <h1 style={{ marginTop: 18, maxWidth: '16ch' }}>Orçamento com Pix, pronto em 1 minuto.</h1>
          <p style={{ marginTop: 10, maxWidth: '48ch' }}>Monte, mande o link pelo WhatsApp e o cliente aprova e paga pelo celular.</p>
        </div>
      </header>
      <main className="band">
        <Formularios inicio={entrar ? 'entrar' : 'criar'} />
      </main>
    </>
  );
}

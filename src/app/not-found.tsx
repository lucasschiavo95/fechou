import Link from 'next/link';
import Marca from '@/components/Marca';

export const metadata = { title: 'Página não encontrada · Fechou' };

export default function NaoEncontrado() {
  return (
    <>
      <header className="top band">
        <div className="wrap"><Marca href="/" /></div>
      </header>
      <main className="band nao-achou">
        <h1>Não achamos esta página</h1>
        <p className="sub">Se você recebeu um link de orçamento, ele pode ter sido trocado ou apagado. Peça o link novo para quem te mandou.</p>
        <p className="acts"><Link className="btn pri grande" href="/">Ir para o início</Link></p>
      </main>
    </>
  );
}

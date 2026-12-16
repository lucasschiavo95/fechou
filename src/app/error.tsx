'use client';
import Link from 'next/link';

// Aparece quando uma página dá erro no servidor. No ar, o motivo não vem até aqui,
// então a página /saude diz o que falta configurar.
export default function Erro({ reset, error }: { reset: () => void; error: Error & { digest?: string } }) {
  return (
    <main className="band nao-achou">
      <h1>Algo deu errado</h1>
      <p className="sub">Tente de novo em alguns segundos. Se continuar, veja se falta configurar alguma coisa no site.</p>
      <p className="acts">
        <button className="pri grande" onClick={() => reset()}>Tentar de novo</button>
        <Link className="btn" href="/saude">Ver o que falta</Link>
      </p>
      {error.digest && <p className="note">Código do erro: {error.digest}</p>}
    </main>
  );
}

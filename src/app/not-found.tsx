import Link from 'next/link';

export default function NaoEncontrado() {
  return (
    <main className="cl" style={{ textAlign: 'center', paddingTop: 80 }}>
      <h1>Página não encontrada</h1>
      <p className="sub" style={{ marginTop: 10 }}>Se você recebeu um link de orçamento, ele pode ter sido trocado ou apagado. Peça um novo a quem te enviou.</p>
      <p style={{ marginTop: 20 }}><Link href="/">Ir para o início</Link></p>
    </main>
  );
}

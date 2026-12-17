import Marca from '@/components/Marca';
import Pedido from './Pedido';

export const metadata = { title: 'Esqueci minha senha · Fechou' };

export default function Recuperar() {
  return (
    <>
      <header className="top band"><div className="wrap"><Marca /></div></header>
      <main className="band"><div className="wrap" style={{ maxWidth: 520 }}><Pedido /></div></main>
    </>
  );
}

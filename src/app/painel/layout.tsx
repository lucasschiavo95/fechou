import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { iniciais } from '@/lib/format';
import { sair } from './acoes';
import Abas from './Abas';
import Conta from './Conta';
import Marca from '@/components/Marca';
import { Avisos } from '@/components/Aviso';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario();
  return (
    <>
      <header className="top band">
        <div className="wrap">
          <Marca href="/painel" />
          <Abas />
          <Conta iniciais={iniciais(u.nome)} nome={u.nome} sair={sair} />
        </div>
      </header>
      <main className="band painel"><div className="wrap">{children}</div></main>
      <Avisos />
    </>
  );
}

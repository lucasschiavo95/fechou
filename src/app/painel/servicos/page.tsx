import { exigirUsuario } from '@/lib/auth';
import { listarServicos } from '@/lib/servicos';
import Catalogo from './Catalogo';

export const metadata = { title: 'Meus serviços · Fechou' };

export default async function Servicos() {
  const u = await exigirUsuario();
  const servicos = await listarServicos(u.id);
  return (
    <div style={{ maxWidth: 720 }}>
      <h1>Meus serviços</h1>
      <p className="sub">Cadastre o que você faz sempre, com o preço. No orçamento, é só tocar para adicionar.</p>
      <Catalogo servicos={servicos} profissao={u.prof} />
    </div>
  );
}

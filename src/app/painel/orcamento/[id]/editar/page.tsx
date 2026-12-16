import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exigirUsuario } from '@/lib/auth';
import { buscarOrcamento } from '@/lib/dados';
import { numero } from '@/lib/orc';
import { listarServicos } from '@/lib/servicos';
import Editor from '../Editor';

export const metadata = { title: 'Editar orçamento · Fechou' };

export default async function EditarOrcamento({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirUsuario();
  const { id } = await params;
  const o = await buscarOrcamento(u.id, id);
  if (!o) notFound();
  const catalogo = (await listarServicos(u.id)).map((s) => ({ nome: s.nome, preco: s.preco }));
  const aprovado = o.status === 'aprovado';
  return (
    <>
      <p><Link href={`/painel/orcamento/${o.id}`}>← Voltar sem salvar</Link></p>
      <h1 style={{ marginTop: 10 }}>Editar orçamento nº {numero(o.numero)}</h1>
      {aprovado && <p className="tag alerta" style={{ marginTop: 12 }}>Já foi aprovado. Se você mudar algo, o cliente precisa aprovar de novo.</p>}
      <div className="ed">
        <Editor id={o.id} catalogo={catalogo} inicial={{ cliente: o.cliente, tel: o.tel, itens: o.itens, desconto: o.desconto, sinal: o.sinal, validade: o.validade, agenda: o.agenda, endereco: o.endereco, obs: o.obs }} />
      </div>
    </>
  );
}

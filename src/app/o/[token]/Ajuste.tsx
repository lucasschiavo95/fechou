'use client';
import { useActionState } from 'react';
import { pedirAjuste, type EstadoAjuste } from './acoes';

export default function Ajuste({ token, nome }: { token: string; nome: string }) {
  const [e, acao, pendente] = useActionState<EstadoAjuste, FormData>(pedirAjuste.bind(null, token), {});
  if (e.ok) return <p className="ok" role="status">Pedido enviado. {nome} vai ajustar e te mandar de novo.</p>;
  return (
    <details>
      <summary>Quero mudar alguma coisa</summary>
      <form action={acao}>
        <label htmlFor="texto">O que você gostaria de mudar?</label>
        <textarea id="texto" name="texto" maxLength={1000} placeholder="Ex.: dá para fazer sem o disjuntor? Prefiro outro dia." required />
        {e.erro && <p className="erro" role="alert">{e.erro}</p>}
        <div className="acts"><button disabled={pendente}>{pendente ? 'Enviando…' : 'Enviar pedido de ajuste'}</button></div>
      </form>
    </details>
  );
}

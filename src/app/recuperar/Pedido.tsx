'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { pedirRecuperacao, type Estado } from './acoes';

export default function Pedido() {
  const [e, acao, enviando] = useActionState<Estado, FormData>(pedirRecuperacao, {});
  if (e.ok)
    return (
      <div className="card" role="status">
        <h2>Confira seu e-mail</h2>
        <p className="sub">Se existir uma conta com esse e-mail, mandamos um link para criar uma senha nova. Ele vale por 1 hora. Olhe também a caixa de spam.</p>
        <div className="acts"><Link className="btn" href="/entrar?entrar=1">Voltar para entrar</Link></div>
      </div>
    );
  return (
    <form className="card" action={acao}>
      <h2>Esqueci minha senha</h2>
      <p className="sub">Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.</p>
      <label htmlFor="r-email">E-mail</label>
      <input id="r-email" name="email" type="email" autoComplete="email" required />
      {e.erro && <p className="erro" role="alert">{e.erro}</p>}
      <div className="acts">
        <button className="pri" disabled={enviando}>{enviando ? 'Enviando…' : 'Mandar link'}</button>
        <Link className="btn" href="/entrar?entrar=1">Voltar</Link>
      </div>
    </form>
  );
}

'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { criarConta, entrar, type Estado } from './acoes';

export default function Formularios() {
  const [e1, entrarAcao, p1] = useActionState<Estado, FormData>(entrar, {});
  const [e2, criarAcao, p2] = useActionState<Estado, FormData>(criarConta, {});
  return (
    <div className="auth">
      <form className="card" action={criarAcao}>
        <h2>Criar conta grátis</h2>
        <p className="sub">Leva 30 segundos. Depois você coloca sua chave Pix.</p>
        <label htmlFor="c-nome">Seu nome ou empresa</label>
        <input id="c-nome" name="nome" autoComplete="name" required />
        <label htmlFor="c-email">E-mail</label>
        <input id="c-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="c-senha">Senha</label>
        <input id="c-senha" name="senha" type="password" autoComplete="new-password" minLength={8} required />
        {e2.erro && <p className="erro" role="alert">{e2.erro}</p>}
        <div className="acts"><button className="pri" disabled={p2}>{p2 ? 'Criando…' : 'Criar conta'}</button></div>
      </form>
      <form className="card" action={entrarAcao}>
        <h2>Já tenho conta</h2>
        <p className="sub">Entre com seu e-mail e senha.</p>
        <label htmlFor="e-email">E-mail</label>
        <input id="e-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="e-senha">Senha</label>
        <input id="e-senha" name="senha" type="password" autoComplete="current-password" required />
        {e1.erro && <p className="erro" role="alert">{e1.erro}</p>}
        <div className="acts" style={{ alignItems: 'center' }}>
          <button disabled={p1}>{p1 ? 'Entrando…' : 'Entrar'}</button>
          <Link href="/recuperar">Esqueci minha senha</Link>
        </div>
      </form>
    </div>
  );
}

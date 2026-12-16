'use client';
import { useActionState } from 'react';
import { redefinirSenha, type Estado } from '../acoes';

export default function NovaSenha({ token }: { token: string }) {
  const [e, acao, salvando] = useActionState<Estado, FormData>(redefinirSenha.bind(null, token), {});
  return (
    <form className="card" action={acao}>
      <h2>Criar senha nova</h2>
      <p className="sub">Depois de salvar, você entra direto. Outros aparelhos onde sua conta estava aberta vão pedir a senha nova.</p>
      <label htmlFor="n-senha">Senha nova</label>
      <input id="n-senha" name="senha" type="password" autoComplete="new-password" minLength={8} required />
      <label htmlFor="n-confirma">Repita a senha nova</label>
      <input id="n-confirma" name="confirma" type="password" autoComplete="new-password" minLength={8} required />
      {e.erro && <p className="erro" role="alert">{e.erro}</p>}
      <div className="acts"><button className="pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar senha nova'}</button></div>
    </form>
  );
}

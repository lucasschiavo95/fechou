'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { criarConta, entrar, type Estado } from './acoes';

// Uma coisa de cada vez: quem chega pela primeira vez vê "Criar conta"; quem saiu ou perdeu a sessão volta em "Entrar".
export default function Formularios({ inicio }: { inicio: 'criar' | 'entrar' }) {
  const [e1, entrarAcao, p1] = useActionState<Estado, FormData>(entrar, {});
  const [e2, criarAcao, p2] = useActionState<Estado, FormData>(criarConta, {});
  const [aba, setAba] = useState(inicio);
  const tab = (k: 'criar' | 'entrar', r: string) => (
    <button type="button" role="tab" id={`aba-${k}`} aria-controls={`painel-${k}`} aria-selected={aba === k} tabIndex={aba === k ? 0 : -1}
      onClick={() => setAba(k)} onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = k === 'criar' ? 'entrar' : 'criar'; setAba(o); document.getElementById(`aba-${o}`)?.focus(); } }}>
      {r}
    </button>
  );
  return (
    <div className="auth">
      <div className="auth-abas" role="tablist" aria-label="Conta">
        {tab('criar', 'Criar conta')}
        {tab('entrar', 'Já tenho conta')}
      </div>
      <form className="card" action={criarAcao} role="tabpanel" id="painel-criar" aria-labelledby="aba-criar" hidden={aba !== 'criar'}>
        <h2>Criar conta grátis</h2>
        <p className="sub">Leva 30 segundos. Depois você coloca sua chave Pix.</p>
        <label htmlFor="c-nome">Seu nome ou empresa</label>
        <input id="c-nome" name="nome" autoComplete="name" required />
        <label htmlFor="c-email">E-mail</label>
        <input id="c-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="c-senha">Senha</label>
        <input id="c-senha" name="senha" type="password" autoComplete="new-password" minLength={8} required aria-describedby="dica-senha" />
        <p className="note" id="dica-senha" style={{ marginTop: 4 }}>Pelo menos 8 letras ou números.</p>
        {e2.erro && <p className="erro" role="alert">{e2.erro}</p>}
        <div className="acts"><button className="pri grande" disabled={p2}>{p2 ? 'Criando…' : 'Criar conta'}</button></div>
      </form>
      <form className="card" action={entrarAcao} role="tabpanel" id="painel-entrar" aria-labelledby="aba-entrar" hidden={aba !== 'entrar'}>
        <h2>Entrar</h2>
        <p className="sub">Com o e-mail e a senha da sua conta.</p>
        <label htmlFor="e-email">E-mail</label>
        <input id="e-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="e-senha">Senha</label>
        <input id="e-senha" name="senha" type="password" autoComplete="current-password" required />
        {e1.erro && <p className="erro" role="alert">{e1.erro}</p>}
        <div className="acts"><button className="pri grande" disabled={p1}>{p1 ? 'Entrando…' : 'Entrar'}</button></div>
        <p style={{ marginTop: 12, textAlign: 'center' }}><Link href="/recuperar">Esqueci minha senha</Link></p>
      </form>
    </div>
  );
}

import Link from 'next/link';
import Marca from '@/components/Marca';
import { nomesDeBanco, q, urlDoBanco } from '@/lib/db';
import { MIGRACOES } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Como está o site · Fechou', robots: { index: false } };

type Item = { ok: boolean; titulo: string; texto: string; opcional?: boolean };

// Traduz o erro do banco em algo que dá para resolver, sem mostrar endereço, usuário ou senha.
function motivo(e: unknown): string {
  const c = String((e as { code?: string })?.code || '');
  const m = String((e as Error)?.message || '');
  if (m.startsWith('Falta o banco')) return m;
  if (c === 'ENOTFOUND' || c === 'EAI_AGAIN') return 'O endereço do banco não foi encontrado. Confira se o DATABASE_URL foi copiado inteiro, ou ligue o banco de novo em Storage.';
  if (c === '28P01' || c === '28000') return 'O banco recusou a senha. Ligue o banco de novo ao projeto em Storage para atualizar o DATABASE_URL.';
  if (c === '3D000') return 'O banco de dados indicado no DATABASE_URL não existe.';
  if (c === 'ETIMEDOUT' || /timeout/i.test(m)) return 'O banco demorou demais para responder. No Neon, veja se o banco não está pausado ou apagado.';
  if (c === 'ECONNREFUSED') return 'O banco recusou a conexão. Confira o endereço no DATABASE_URL.';
  if (/ssl/i.test(m)) return 'Problema na conexão segura com o banco. Use o DATABASE_URL que o Neon fornece, com sslmode=require.';
  return `O banco deu um erro${c ? ` (código ${c})` : ''}. Publique de novo; se continuar, mande este código para quem cuida do app.`;
}

export default async function Saude() {
  const itens: Item[] = [];
  const temUrl = !!urlDoBanco();
  try {
    const [r] = await q<{ v: number }>('select coalesce(max(versao), 0)::int as v from migracoes');
    const v = r?.v ?? 0;
    itens.push({ ok: v === MIGRACOES.length, titulo: 'Banco de dados', texto: v === MIGRACOES.length ? (temUrl ? 'Conectado e atualizado.' : 'Usando o banco local de teste (sem DATABASE_URL).') : `Conectado, mas na versão ${v} de ${MIGRACOES.length}. Recarregue a página.` });
  } catch (e) {
    console.error('Saúde: banco com problema:', e);
    itens.push({ ok: false, titulo: 'Banco de dados', texto: temUrl ? motivo(e) : `Falta o banco: na Vercel, abra Storage, crie um banco Neon, ligue ao projeto (marcando Production) e publique de novo (Deployments → Redeploy). Esta versão do site é de ${process.env.VERCEL_ENV === 'production' ? 'produção (Production)' : process.env.VERCEL_ENV === 'preview' ? 'teste (Preview)' : 'outro ambiente'}. Variáveis de banco que ela recebeu: ${nomesDeBanco().join(', ') || 'nenhuma'}.` });
  }
  const email = !!process.env.RESEND_API_KEY;
  itens.push({ ok: email, opcional: true, titulo: 'E-mail', texto: email ? 'Ligado: "Esqueci minha senha" e os avisos por e-mail funcionam.' : 'Desligado. Sem ele, "Esqueci minha senha" não manda e-mail. Veja "E-mail" no README.' });
  const dominio = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  itens.push({ ok: !!dominio, opcional: true, titulo: 'Endereço do site', texto: dominio ? `Os links dos e-mails usam ${dominio}.` : 'Os links dos e-mails usam o endereço de quem abriu o site.' });
  const tudoOk = itens.every((i) => i.ok || i.opcional);
  return (
    <>
      <header className="top band"><div className="wrap"><Marca href="/" /></div></header>
      <main className="band saude">
        <h1>{tudoOk ? 'O site está funcionando' : 'Falta configurar uma coisa'}</h1>
        <p className="sub">Esta página confere o que o Fechou precisa para funcionar no ar. Não mostra senhas nem dados de ninguém.</p>
        <ul>
          {itens.map((i) => (
            <li key={i.titulo} className={i.ok ? 'bom' : i.opcional ? '' : 'ruim'}>
              <b>{i.ok ? '✓' : i.opcional ? '–' : '✗'} {i.titulo}{i.opcional && !i.ok ? ' (opcional)' : ''}</b>
              <span>{i.texto}</span>
            </li>
          ))}
        </ul>
        {tudoOk && <p className="acts"><Link className="btn pri grande" href="/entrar">Abrir o Fechou</Link></p>}
      </main>
    </>
  );
}

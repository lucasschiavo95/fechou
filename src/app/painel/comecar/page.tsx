import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import { conferirChave, NOME_TIPO, type TipoChave } from '@/lib/pix';
import { listarServicos } from '@/lib/servicos';
import { exemplosPara } from '@/lib/exemplos';
import { dinheiro } from '@/lib/format';
import { Negocio, Pix } from './Passos';
import { terminar } from './acoes';
import { chavesVapid } from '@/lib/config';
import LigarAvisos from '../LigarAvisos';

export const metadata = { title: 'Começar · Fechou' };

const TITULOS = ['', 'Conte sobre o seu trabalho', 'Onde você recebe o Pix?', 'Tudo pronto para o primeiro orçamento'];
const SUBS = ['', 'Isso aparece para o cliente no orçamento.', 'O cliente paga direto para esta chave. O Fechou não toca no seu dinheiro.', 'Mande pelo WhatsApp. O cliente aprova e paga com Pix pelo celular.'];

export default async function Comecar({ searchParams }: { searchParams: Promise<{ passo?: string }> }) {
  const u = await exigirUsuario();
  const n = Math.min(3, Math.max(1, parseInt((await searchParams).passo || '1') || 1));
  const pixOk = conferirChave(u.pix_tipo, u.pix_chave);
  const temPix = pixOk.ok && !!pixOk.chave;
  const catalogo = n === 3 ? await listarServicos(u.id) : [];
  const exemplos = exemplosPara(u.prof);
  const vapid = n === 3 ? (await chavesVapid()).publicKey : null;
  return (
    <div className="comecar">
      <div className="com-topo">
        <span>Passo {n} de 3</span>
        <Link href="/painel">Fazer depois</Link>
      </div>
      <div className="com-prog" aria-hidden="true">{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''} />)}</div>
      <h1>{TITULOS[n]}</h1>
      <p className="sub">{SUBS[n]}</p>
      {n === 1 && <Negocio inicial={{ nome: u.nome, prof: u.prof, whats: u.whats, cidade: u.cidade }} />}
      {n === 2 && <Pix inicial={{ pix_tipo: u.pix_tipo || 'cel', pix_chave: u.pix_chave, pix_nome: u.pix_nome || u.nome }} cidade={u.cidade} />}
      {n === 3 && (
        <form action={terminar} className="com-form">
          <ul className="com-resumo">
            <li className="feito"><b>{u.nome}</b>{u.prof ? ` · ${u.prof}` : ''}{u.cidade ? ` · ${u.cidade}` : ''} <Link href="/painel/comecar?passo=1">Mudar</Link></li>
            <li className={temPix ? 'feito' : 'falta'}>{temPix ? <>Pix: <b>{pixOk.chave}</b> ({NOME_TIPO[(u.pix_tipo || 'cel') as TipoChave]})</> : <>Pix ainda não cadastrado: o cliente não vai conseguir pagar pelo link.</>} <Link href="/painel/comecar?passo=2">{temPix ? 'Mudar' : 'Cadastrar'}</Link></li>
          </ul>
          {catalogo.length === 0 && (
            <label className="com-exemplos">
              <input type="checkbox" name="exemplos" value="sim" defaultChecked />
              <span><b>Pôr {exemplos.length} serviços comuns na minha lista</b><small>{exemplos.slice(0, 4).map(([s, p]) => `${s} (${dinheiro(p)})`).join(', ')}{exemplos.length > 4 ? ' e outros' : ''}. Depois você muda os nomes e os preços.</small></span>
            </label>
          )}
          <LigarAvisos vapid={vapid} modo="passo" />
          <div className="com-barra"><button className="pri grande">Criar meu primeiro orçamento</button><small>Você pode mudar tudo isso depois em Meus dados.</small></div>
        </form>
      )}
    </div>
  );
}

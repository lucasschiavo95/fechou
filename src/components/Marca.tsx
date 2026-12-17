import Link from 'next/link';

// Logo: o quadrado amarelo do ícone do app + o nome. O amarelo fica como destaque, não como fundo da tela.
export default function Marca({ href }: { href?: string }) {
  const conteudo = <><span className="marca-f" aria-hidden="true">F.</span>Fechou</>;
  return href ? <Link href={href} className="marca">{conteudo}</Link> : <span className="marca">{conteudo}</span>;
}

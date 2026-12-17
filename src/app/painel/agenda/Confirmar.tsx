'use client';
import { useRouter } from 'next/navigation';

// Abre o WhatsApp com a confirmação pronta e anota no orçamento que ela foi mandada.
export default function Confirmar({ id, href, feito }: { id: string; href: string; feito: boolean }) {
  const router = useRouter();
  return (
    <a
      className="btn wa tom"
      href={href}
      onClick={() => {
        // keepalive: o pedido termina mesmo que o WhatsApp abra nesta aba.
        fetch(`/painel/agenda/${id}/confirmado`, { method: 'POST', keepalive: true }).then(() => router.refresh(), () => {});
      }}
    >
      {feito ? 'Confirmar de novo' : 'Confirmar no WhatsApp'}
    </a>
  );
}

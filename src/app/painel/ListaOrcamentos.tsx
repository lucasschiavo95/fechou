import Link from 'next/link';
import { agendaTexto, data, dinheiro } from '@/lib/format';
import { devido, etapa, numero, totais, valorSinal, type Orcamento } from '@/lib/orc';
import { situacao } from '@/lib/pendencias';
import Icone from '@/components/Icone';

// Uma linha por orçamento: cliente, situação, número, data e valor. Usada no Início e em Orçamentos.
export default function ListaOrcamentos({ lista, agora }: { lista: Orcamento[]; agora: Date }) {
  return (
    <ul className="lista">
      {lista.map((o) => {
        const s = situacao(o, agora);
        const det = o.status === 'aprovado' ? (etapa(o) === 'sinal' ? `aguarda sinal de ${dinheiro(valorSinal(o))}` : `falta ${dinheiro(devido(o))}`) : o.status === 'pago' ? data(o.pago_em) : '';
        return (
          <li key={o.id}>
            <Link href={`/painel/orcamento/${o.id}`}>
              <span className="lin-1">
                <b>{o.cliente || 'Cliente sem nome'}</b>
                <span className={`st ${s.tom}`}><Icone nome={s.icone} tam={15} traco={2.4} />{s.t}{det && <span className="mut"> · {det}</span>}</span>
                <small>nº {numero(o.numero)} · {data(o.criado_em)}{o.agenda && o.status !== 'recusado' && o.status !== 'pago' ? ` · serviço ${agendaTexto(o.agenda)}` : ''}</small>
              </span>
              <b className="amt">{dinheiro(totais(o).total)}</b>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

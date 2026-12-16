'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

// Aviso que aparece embaixo depois de uma ação, com "Desfazer". Fica no layout, então continua
// à vista mesmo quando o cartão que tinha o botão some da tela.
type Msg = { texto: string; desfazer?: () => Promise<void>; n: number };
let mostrar: ((m: Msg) => void) | null = null;
let contador = 0;

export function Avisos() {
  const [m, setM] = useState<Msg | null>(null);
  const router = useRouter();
  const [desfazendo, start] = useTransition();
  useEffect(() => {
    mostrar = setM;
    return () => { mostrar = null; };
  }, []);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => setM(null), 8000);
    return () => clearTimeout(t);
  }, [m]);
  return (
    <div className="aviso-flutua" role="status" aria-live="polite">
      {m && (
        <div key={m.n}>
          <span>{m.texto}</span>
          {m.desfazer && (
            <button type="button" disabled={desfazendo} onClick={() => start(async () => { await m.desfazer!(); setM({ texto: 'Desfeito.', n: ++contador }); router.refresh(); })}>
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Botão que roda uma ação do servidor sem recarregar a página e mostra o aviso com "Desfazer".
export function BotaoAcao({ acao, desfazer, rotulo, texto, className }: { acao: () => Promise<void>; desfazer?: () => Promise<void>; rotulo: string; texto: string; className?: string }) {
  const router = useRouter();
  const [rodando, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={rodando}
      onClick={() => start(async () => {
        await acao();
        mostrar?.({ texto, desfazer, n: ++contador });
        router.refresh();
      })}
    >
      {rodando ? 'Salvando…' : rotulo}
    </button>
  );
}

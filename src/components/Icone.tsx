// Ícones de traço, todos no mesmo estilo. Decorativos: o texto ao lado sempre diz o que é.
const P: Record<string, React.ReactNode> = {
  espera: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  olho: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  lapis: <><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></>,
  check: <path d="M5 12l5 5L20 7" />,
  alerta: <><path d="M12 3l10 18H2L12 3z" /><path d="M12 10v5M12 18v.01" /></>,
  pago: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  vencido: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5M12 16v.01" /></>,
  inicio: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>,
  agenda: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  doc: <><path d="M6 2.5h8l4 4V21.5H6z" /><path d="M14 2.5v4h4M9 12h6M9 16h6" /></>,
  servicos: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></>,
  ganhos: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  zap: <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.4A9 9 0 1 1 21 12z" />,
  seta: <path d="M9 6l6 6-6 6" />,
  sino: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  dinheiro: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
};

export type NomeIcone = keyof typeof P;

export default function Icone({ nome, tam = 18, traco = 2 }: { nome: string; tam?: number; traco?: number }) {
  return (
    <svg className="ico" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {P[nome]}
    </svg>
  );
}

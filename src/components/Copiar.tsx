'use client';
import { useState } from 'react';

export default function Copiar({ texto, rotulo = 'Copiar', feito: textoFeito = 'Copiado!', className = '' }: { texto: string; rotulo?: string; feito?: string; className?: string }) {
  const [feito, setFeito] = useState<'' | 'ok' | 'falhou'>('');
  return (
    <button
      type="button"
      className={className}
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setFeito('ok');
        } catch {
          setFeito('falhou');
        }
        setTimeout(() => setFeito(''), 4000);
      }}
    >
      {feito === 'ok' ? textoFeito : feito === 'falhou' ? 'Selecione e copie' : rotulo}
    </button>
  );
}

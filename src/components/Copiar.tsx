'use client';
import { useState } from 'react';

export default function Copiar({ texto, rotulo = 'Copiar', className = '' }: { texto: string; rotulo?: string; className?: string }) {
  const [feito, setFeito] = useState<'' | 'ok' | 'falhou'>('');
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setFeito('ok');
        } catch {
          setFeito('falhou');
        }
        setTimeout(() => setFeito(''), 2500);
      }}
    >
      {feito === 'ok' ? 'Copiado!' : feito === 'falhou' ? 'Selecione e copie' : rotulo}
    </button>
  );
}

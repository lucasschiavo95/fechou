'use client';
import { useEffect, useState } from 'react';

type Tema = 'auto' | 'claro' | 'escuro';
const CHAVE = 'fechou-tema';

// Roda no <head>, antes da página aparecer, para não piscar no tema errado.
// window.__tema(t) aplica o tema: marca o <html> e acerta a cor da barra do navegador.
export const SCRIPT_TEMA = `(function(){var h=document.documentElement;window.__tema=function(t){if(t==='claro'||t==='escuro')h.setAttribute('data-tema',t);else h.removeAttribute('data-tema');document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){if(m.dataset.media===undefined)m.dataset.media=m.getAttribute('media')||'';if(t==='claro'||t==='escuro'){m.removeAttribute('media');m.setAttribute('content',t==='escuro'?'#121212':'#ffffff')}else{if(m.dataset.media)m.setAttribute('media',m.dataset.media);m.setAttribute('content',/dark/.test(m.dataset.media)?'#121212':'#ffffff')}})};try{window.__tema(localStorage.getItem('${CHAVE}'))}catch(e){}})()`;

const OPCOES: [Tema, string][] = [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']];

// Escolha de aparência. "Automático" segue o celular ou o computador; a escolha fica guardada neste aparelho.
export default function EscolherTema() {
  const [tema, setTema] = useState<Tema | null>(null);
  useEffect(() => {
    let t: Tema = 'auto';
    try { const s = localStorage.getItem(CHAVE); if (s === 'claro' || s === 'escuro') t = s; } catch {}
    setTema(t);
    (window as unknown as { __tema?: (t: string) => void }).__tema?.(t);
  }, []);
  const mudar = (t: Tema) => {
    try { if (t === 'auto') localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, t); } catch {}
    (window as unknown as { __tema?: (t: string) => void }).__tema?.(t);
    setTema(t);
  };
  return (
    <div className="tema">
      <p id="tema-rot">Aparência</p>
      <div className="tema-ops" role="radiogroup" aria-labelledby="tema-rot">
        {OPCOES.map(([v, r]) => (
          <label key={v}>
            <input type="radio" name="tema" value={v} checked={tema === v} onChange={() => mudar(v)} />
            {r}
          </label>
        ))}
      </div>
    </div>
  );
}

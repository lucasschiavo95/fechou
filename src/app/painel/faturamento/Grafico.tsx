'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { dinheiro } from '@/lib/format';

export type Barra = { rotulo: string; nome: string; valor: number; pagamentos: number; futuro: boolean; destaque: boolean };

const ALTURA = 240;
const ESQ = 64; // espaço dos valores do eixo
const TOPO = 22;
const BASE = 28;

// Teto "redondo" do eixo: 1, 2, 2,5 ou 5 vezes uma potência de 10.
function teto(v: number) {
  if (v <= 0) return 100;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= v)!;
}
// Formato curto feito à mão: o Intl compacto sai diferente no Node e no navegador.
function curtoFmt(v: number): string {
  const umaCasa = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  if (v >= 1_000_000) return `R$ ${umaCasa(v / 1_000_000)} mi`;
  if (v >= 1000) return `R$ ${umaCasa(v / 1000)} mil`;
  return `R$ ${Math.round(v)}`;
}
const curto = { format: curtoFmt };

// A dica fica centrada na coluna; nas pontas, alinha pela borda para não sair do gráfico.
function posicaoDica(x: number, largura: number, top: number): CSSProperties {
  if (x > largura * 0.75) return { right: Math.max(0, largura - x - 20), top, transform: 'none' };
  if (x < largura * 0.25) return { left: Math.max(0, x - 20), top, transform: 'none' };
  return { left: x, top };
}

export default function Grafico({ barras, titulo }: { barras: Barra[]; titulo: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(720);
  const [ativo, setAtivo] = useState<number | null>(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargura(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const max = teto(Math.max(...barras.map((b) => b.valor)));
  const alturaUtil = ALTURA - TOPO - BASE;
  const faixa = (largura - ESQ) / barras.length;
  const grossura = Math.min(24, faixa * 0.6);
  const y = (v: number) => TOPO + alturaUtil - (v / max) * alturaUtil;
  const linhas = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const b = ativo !== null ? barras[ativo] : null;
  const xDe = (i: number) => ESQ + faixa * i + faixa / 2;

  return (
    <figure className="graf" ref={caixa} onPointerLeave={() => setAtivo(null)}>
      <svg viewBox={`0 0 ${largura} ${ALTURA}`} style={{ width: '100%', height: 'auto' }} role="group" aria-label={titulo}>
        {linhas.map((v) => (
          <g key={v} aria-hidden="true">
            <line x1={ESQ} x2={largura} y1={y(v)} y2={y(v)} className="grade" />
            <text x={ESQ - 8} y={y(v) + 4} textAnchor="end" className="eixo">{curto.format(v)}</text>
          </g>
        ))}
        {barras.map((m, i) => {
          const h = Math.max(0, ((m.valor / max) * alturaUtil));
          const x = xDe(i) - grossura / 2;
          const topo = y(m.valor);
          const r = Math.min(4, h);
          // Ponta arredondada em cima, quadrada na base
          const caminho = h > 0 ? `M${x},${topo + r} q0,-${r} ${r},-${r} h${grossura - 2 * r} q${r},0 ${r},${r} V${y(0)} H${x} Z` : '';
          return (
            <g key={m.rotulo}>
              {caminho && <path d={caminho} className={`barra${ativo === i ? ' on' : ''}`} />}
              {m.destaque && m.valor > 0 && (
                // Perto da borda direita o número encosta no fim do gráfico em vez de ser cortado.
                xDe(i) > largura - 40
                  ? <text x={largura} y={topo - 6} textAnchor="end" className="valor">{curto.format(m.valor)}</text>
                  : <text x={xDe(i)} y={topo - 6} textAnchor="middle" className="valor">{curto.format(m.valor)}</text>
              )}
              <text x={xDe(i)} y={ALTURA - 8} textAnchor="middle" className={`eixo${m.futuro ? ' futuro' : ''}`} aria-hidden="true">{m.rotulo}</text>
              <rect
                x={ESQ + faixa * i} y={TOPO - 10} width={faixa} height={alturaUtil + 10} fill="transparent"
                tabIndex={m.futuro ? -1 : 0} role="img"
                aria-label={`${m.nome}: ${dinheiro(m.valor)}${m.pagamentos ? ` em ${m.pagamentos} ${m.pagamentos === 1 ? 'pagamento' : 'pagamentos'}` : ''}`}
                onPointerEnter={() => setAtivo(i)} onFocus={() => setAtivo(i)} onBlur={() => setAtivo(null)}
              />
            </g>
          );
        })}
        <line x1={ESQ} x2={largura} y1={y(0)} y2={y(0)} className="base" aria-hidden="true" />
      </svg>
      {b && ativo !== null && (
        <div className="dica" style={posicaoDica(xDe(ativo), largura, Math.max(0, y(b.valor) - 64))} aria-hidden="true">
          <b>{dinheiro(b.valor)}</b>
          <span>{b.nome}{b.futuro ? '' : ` · ${b.pagamentos} ${b.pagamentos === 1 ? 'pagamento' : 'pagamentos'}`}</span>
        </div>
      )}
    </figure>
  );
}

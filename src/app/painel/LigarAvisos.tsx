'use client';
import { useEffect, useState } from 'react';
import Icone from '@/components/Icone';
import { usePush } from './perfil/usePush';

const DISPENSADO = 'fechou-avisos-dispensado';

// Oferece ligar as notificações neste celular.
// "passo": no fim do primeiro acesso. "inicio": lembrete no Início enquanto estiver desligado.
export default function LigarAvisos({ vapid, modo }: { vapid: string | null; modo: 'passo' | 'inicio' }) {
  const { estado, msg, ocupado, ligar } = usePush(vapid);
  const [dispensado, setDispensado] = useState(true);
  useEffect(() => setDispensado(localStorage.getItem(DISPENSADO) === '1'), []);

  if (modo === 'inicio') {
    if (dispensado || (estado !== 'desligado' && estado !== 'iphone')) return null;
    const dispensar = () => { localStorage.setItem(DISPENSADO, '1'); setDispensado(true); };
    return (
      <div className="pend avisos-pend">
        <div className="pend-t"><Icone nome="sino" tam={22} /><div><b>Saiba na hora quando o cliente aprova ou paga</b>
          <small>{estado === 'iphone' ? 'No iPhone, os avisos funcionam com o Fechou na tela de início: toque em Compartilhar e depois em Adicionar à Tela de Início.' : 'Ligue os avisos neste celular. Você pode desligar quando quiser em Meus dados.'}</small></div></div>
        <div className="pend-b">
          {estado === 'desligado' && <button type="button" onClick={ligar} disabled={ocupado}>{ocupado ? 'Ligando…' : 'Ligar avisos'}</button>}
          <button type="button" className="link" onClick={dispensar}>Agora não</button>
        </div>
        {msg && <p className="note" role="status" style={{ margin: 0 }}>{msg}</p>}
      </div>
    );
  }

  if (estado === 'carregando' || estado === 'sem-config' || estado === 'sem-suporte') return null;
  return (
    <div className="com-avisos">
      <Icone nome="sino" tam={22} />
      <div>
        <b>Avisos no celular</b>
        <small>Saiba na hora quando o cliente abre, aprova ou avisa que pagou.</small>
        {estado === 'desligado' && <button type="button" onClick={ligar} disabled={ocupado}>{ocupado ? 'Ligando…' : 'Ligar avisos neste celular'}</button>}
        {estado === 'ligado' && <p className="com-ok">Avisos ligados neste celular.</p>}
        {estado === 'iphone' && <small>No iPhone, coloque o Fechou na tela de início (Compartilhar → Adicionar à Tela de Início) e ligue em Meus dados.</small>}
        {estado === 'bloqueado' && <small>As notificações estão bloqueadas neste navegador. Dá para liberar depois, no cadeado ao lado do endereço.</small>}
        {msg && <small role="status">{msg}</small>}
      </div>
    </div>
  );
}

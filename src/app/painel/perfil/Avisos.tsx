'use client';
import { useEffect, useState, useTransition } from 'react';
import { ativarPush, desativarPush, mudarAvisoEmail, pushAtivoAqui, testarAvisos } from './avisos-acoes';

type Estado = 'carregando' | 'sem-suporte' | 'iphone' | 'bloqueado' | 'desligado' | 'ligado' | 'sem-config';

function chaveBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

function nomeAparelho() {
  const ua = navigator.userAgent;
  const so = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Computador';
  const nav = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  return [so, nav].filter(Boolean).join(' · ');
}

export default function Avisos({ vapid, avisoEmail, email, aparelhos }: { vapid: string | null; avisoEmail: boolean; email: string; aparelhos: number }) {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [msg, setMsg] = useState('');
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    (async () => {
      if (!vapid) return setEstado('sem-config');
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      const instalado = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setEstado(ios && !instalado ? 'iphone' : 'sem-suporte');
      if (Notification.permission === 'denied') return setEstado('bloqueado');
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      setEstado(sub && (await pushAtivoAqui(sub.endpoint)) ? 'ligado' : 'desligado');
    })().catch(() => setEstado('sem-suporte'));
  }, [vapid]);

  const ligar = () =>
    iniciar(async () => {
      setMsg('');
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        await navigator.serviceWorker.ready;
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return setEstado(perm === 'denied' ? 'bloqueado' : 'desligado');
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(vapid!) }));
        const r = await ativarPush(sub.toJSON(), nomeAparelho());
        if ('erro' in r && r.erro) return setMsg(r.erro);
        setEstado('ligado');
        setMsg('Pronto! Este aparelho vai receber os avisos.');
      } catch {
        setMsg('Não deu para ligar os avisos neste navegador. Tente pelo Chrome ou, no iPhone, pelo app instalado na tela de início.');
      }
    });

  const desligar = () =>
    iniciar(async () => {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await desativarPush(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
      }
      setEstado('desligado');
      setMsg('Avisos desligados neste aparelho.');
    });

  const testar = () =>
    iniciar(async () => {
      const r = await testarAvisos();
      if (r.erro) return setMsg(r.erro);
      const partes = [r.email && 'por e-mail', r.aparelhos && `para ${r.aparelhos} ${r.aparelhos === 1 ? 'aparelho' : 'aparelhos'}`].filter(Boolean);
      setMsg(partes.length ? `Aviso de teste enviado ${partes.join(' e ')}.` : 'Nenhum aviso ligado: ligue o e-mail ou as notificações acima.');
    });

  return (
    <section className="passo" style={{ maxWidth: 720, marginTop: 28 }} aria-labelledby="t-avisos">
      <h2 id="t-avisos">Avisos</h2>
      <p className="note">Saiba na hora quando o cliente abre o link, aprova, pede ajuste ou avisa que pagou.</p>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 400, minHeight: 44, marginTop: 8 }}>
        <input type="checkbox" defaultChecked={avisoEmail} style={{ width: 22, minHeight: 22 }} onChange={(e) => { const v = e.currentTarget.checked; iniciar(() => mudarAvisoEmail(v)); }} />
        <span>Por e-mail, em <b>{email}</b></span>
      </label>

      <div style={{ marginTop: 12 }}>
        <b>Notificação neste aparelho</b>
        {estado === 'carregando' && <p className="note">Verificando…</p>}
        {estado === 'sem-config' && <p className="note">As notificações ainda não foram configuradas neste site (faltam as chaves VAPID).</p>}
        {estado === 'sem-suporte' && <p className="note">Este navegador não recebe notificações. No Android, use o Chrome.</p>}
        {estado === 'iphone' && (
          <p className="note">No iPhone, as notificações só funcionam com o Fechou na tela de início: toque em <b>Compartilhar</b>, depois em <b>Adicionar à Tela de Início</b>, abra o Fechou por lá e volte aqui em Meus dados.</p>
        )}
        {estado === 'bloqueado' && <p className="note">As notificações estão bloqueadas para este site. Libere nas configurações do navegador (no cadeado ao lado do endereço) e recarregue a página.</p>}
        {estado === 'desligado' && (
          <div className="acts"><button className="pri" onClick={ligar} disabled={ocupado}>{ocupado ? 'Ligando…' : 'Ligar notificações neste aparelho'}</button></div>
        )}
        {estado === 'ligado' && (
          <>
            <p className="ok" style={{ marginTop: 6 }}>Ligadas neste aparelho.</p>
            <div className="acts"><button onClick={desligar} disabled={ocupado}>Desligar neste aparelho</button></div>
          </>
        )}
        {aparelhos > 0 && <p className="note">{aparelhos === 1 ? '1 aparelho recebe notificações' : `${aparelhos} aparelhos recebem notificações`} nesta conta.</p>}
      </div>

      <div className="acts" style={{ marginTop: 14 }}><button onClick={testar} disabled={ocupado}>Mandar um aviso de teste</button></div>
      {msg && <p className="note" role="status" style={{ color: 'var(--ink)', fontWeight: 600 }}>{msg}</p>}
    </section>
  );
}

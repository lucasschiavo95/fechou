'use client';
import { useEffect, useState, useTransition } from 'react';
import { ativarPush, desativarPush, pushAtivoAqui } from './avisos-acoes';

export type Estado = 'carregando' | 'sem-suporte' | 'iphone' | 'bloqueado' | 'desligado' | 'ligado' | 'sem-config';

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

// Notificações no aparelho: em que pé estão e como ligar ou desligar.
// Usado em Meus dados, no primeiro acesso e no lembrete do Início.
export function usePush(vapid: string | null) {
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

  return { estado, msg, setMsg, ocupado, iniciar, ligar, desligar };
}

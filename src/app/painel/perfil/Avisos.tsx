'use client';
import { mudarAvisoEmail, testarAvisos } from './avisos-acoes';
import { usePush } from './usePush';

export default function Avisos({ vapid, avisoEmail, email, aparelhos }: { vapid: string | null; avisoEmail: boolean; email: string; aparelhos: number }) {
  const { estado, msg, setMsg, ocupado, iniciar, ligar, desligar } = usePush(vapid);

  const testar = () =>
    iniciar(async () => {
      const r = await testarAvisos();
      if (r.erro) return setMsg(r.erro);
      const partes = [r.email && 'por e-mail', r.aparelhos && `para ${r.aparelhos} ${r.aparelhos === 1 ? 'aparelho' : 'aparelhos'}`].filter(Boolean);
      setMsg(partes.length ? `Aviso de teste enviado ${partes.join(' e ')}.` : 'Nenhum aviso ligado: ligue o e-mail ou as notificações acima.');
    });

  return (
    <section className="pf-sec pf-largura" aria-labelledby="t-avisos">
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

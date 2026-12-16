import QRCode from 'qrcode';
import { exigirUsuario } from '@/lib/auth';
import { conferirChave, pixCopiaECola } from '@/lib/pix';
import { chavesVapid } from '@/lib/config';
import { one } from '@/lib/db';
import Avisos from './Avisos';
import FormPerfil from './FormPerfil';

export const metadata = { title: 'Meus dados · Fechou' };

export default async function Perfil({ searchParams }: { searchParams: Promise<{ ok?: string; novo?: string }> }) {
  const u = await exigirUsuario();
  const { ok, novo } = await searchParams;
  const chave = conferirChave(u.pix_tipo, u.pix_chave);
  // Pix de teste de R$ 1,00: a pessoa paga para ela mesma e confere se o dinheiro cai na conta certa.
  const teste = chave.ok && chave.chave ? pixCopiaECola({ chave: chave.chave, nome: u.pix_nome || u.nome, cidade: u.cidade, valor: 1, txid: 'TESTEFECHOU' }) : '';
  const qr = teste ? await QRCode.toString(teste, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }) : '';
  const av = await one<{ aviso_email: boolean; n: number }>(
    'select aviso_email, (select count(*)::int from push_inscricoes where usuario_id = $1) as n from usuarios where id = $1',
    [u.id],
  );
  const inicial = { nome: u.nome, prof: u.prof, whats: u.whats, cidade: u.cidade, pix_tipo: u.pix_tipo, pix_chave: u.pix_chave, pix_nome: u.pix_nome, validade: String(u.validade), cor: u.cor };
  return (
    <>
      <FormPerfil inicial={inicial} ok={!!ok} novo={!!novo} qrSalvo={qr && chave.ok ? { svg: qr, tipo: u.pix_tipo, chave: chave.chave } : undefined} />
      {!chave.ok && <p className="tag alerta" role="alert" style={{ marginTop: 18, maxWidth: 560 }}>A chave Pix salva tem um problema: {chave.erro} Seus clientes não conseguem pagar até você corrigir.</p>}
      <Avisos vapid={(await chavesVapid()).publicKey} avisoEmail={av?.aviso_email ?? true} email={u.email} aparelhos={av?.n ?? 0} />
    </>
  );
}

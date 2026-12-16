import QRCode from 'qrcode';
import { exigirUsuario } from '@/lib/auth';
import { conferirChave, pixCopiaECola } from '@/lib/pix';
import Copiar from '@/components/Copiar';
import { chavesVapid } from '@/lib/avisos';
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
      <FormPerfil inicial={inicial} ok={!!ok} novo={!!novo} />
      {!chave.ok && <p className="tag alerta" role="alert" style={{ marginTop: 18, maxWidth: 720 }}>A chave Pix salva tem um problema: {chave.erro} Seus clientes não conseguem pagar até você corrigir.</p>}
      <Avisos vapid={chavesVapid()?.publicKey ?? null} avisoEmail={av?.aviso_email ?? true} email={u.email} aparelhos={av?.n ?? 0} />
      {teste && (
        <section className="passo" style={{ maxWidth: 720, marginTop: 28 }}>
          <h2>Teste o seu Pix</h2>
          <p className="note">Pague R$ 1,00 para você mesmo pelo app do banco. Antes de confirmar, veja se o nome que aparece é o seu: é exatamente isso que o cliente vai ver.</p>
          <div className="pix">
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR Code do Pix de teste de R$ 1,00" />
            <div>
              <b>R$ 1,00</b>
              <div className="acts"><Copiar texto={teste} rotulo="Copiar Pix de teste" /></div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

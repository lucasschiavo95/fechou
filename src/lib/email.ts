import 'server-only';

// Envia e-mail pela API do Resend (resend.com). Sem RESEND_API_KEY, no computador, o e-mail só aparece no terminal.
export async function enviarEmail(m: { para: string; assunto: string; texto: string; html: string }) {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    if (process.env.NODE_ENV === 'production') {
      console.error('RESEND_API_KEY não definida: o e-mail para recuperar a senha não foi enviado.');
      return false;
    }
    console.log(`\n--- E-mail (não enviado: falta RESEND_API_KEY) ---\nPara: ${m.para}\nAssunto: ${m.assunto}\n\n${m.texto}\n---\n`);
    return true;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE || 'Fechou <onboarding@resend.dev>', to: [m.para], subject: m.assunto, text: m.texto, html: m.html }),
  }).catch((e: unknown) => {
    console.error('Falha ao enviar e-mail:', e);
    return null;
  });
  if (r && !r.ok) console.error('Resend recusou o e-mail:', r.status, await r.text().catch(() => ''));
  return !!r?.ok;
}

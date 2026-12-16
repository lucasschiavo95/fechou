import 'server-only';
import { origem } from './dados';

// Endereço do site que vai nos e-mails e avisos. Não vem do pedido, para ninguém conseguir trocar o site do link.
export async function enderecoDoApp() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV !== 'production') return origem();
  return null;
}

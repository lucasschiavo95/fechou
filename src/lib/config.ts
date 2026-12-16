import 'server-only';
import { createECDH, randomBytes } from 'node:crypto';
import { one, q } from './db';

// Segredos que o app cria sozinho na primeira vez e guarda no banco, para não precisar configurar à mão.
// Se a variável de ambiente existir, ela vale mais.
const cache = new Map<string, Promise<string>>();

function guardado(chave: string, gerar: () => string): Promise<string> {
  let p = cache.get(chave);
  if (!p) {
    p = (async () => {
      // Dois servidores subindo juntos: o primeiro grava, o outro lê o que foi gravado.
      await q('insert into config (chave, valor) values ($1, $2) on conflict (chave) do nothing', [chave, gerar()]);
      const r = await one<{ valor: string }>('select valor from config where chave = $1', [chave]);
      if (!r) throw new Error(`Não consegui ler ${chave} do banco.`);
      return r.valor;
    })();
    p.catch(() => cache.delete(chave));
    cache.set(chave, p);
  }
  return p;
}

export async function segredoDaSessao() {
  return process.env.SESSION_SECRET || guardado('sessao', () => randomBytes(32).toString('base64url'));
}

export type ChavesVapid = { publicKey: string; privateKey: string };

function novasChavesVapid(): ChavesVapid {
  for (;;) {
    const ecdh = createECDH('prime256v1');
    ecdh.generateKeys();
    const privada = ecdh.getPrivateKey();
    if (privada.length === 32) return { publicKey: ecdh.getPublicKey().toString('base64url'), privateKey: privada.toString('base64url') };
  }
}

// Chaves das notificações. Não podem mudar depois, senão os aparelhos inscritos param de receber.
export async function chavesVapid(): Promise<ChavesVapid> {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (publicKey && privateKey) return { publicKey, privateKey };
  return JSON.parse(await guardado('vapid', () => JSON.stringify(novasChavesVapid())));
}

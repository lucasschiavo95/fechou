import type { MetadataRoute } from 'next';

// Permite instalar o Fechou na tela de início. No iPhone, é o único jeito de receber notificações.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Fechou',
    short_name: 'Fechou',
    description: 'Orçamento com Pix: o cliente aprova e paga pelo celular.',
    start_url: '/painel',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffcc29',
    lang: 'pt-BR',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SCRIPT_TEMA } from '@/components/Tema';

export const metadata: Metadata = {
  title: 'Fechou',
  description: 'Orçamentos com Pix para autônomos, com link de aprovação para o cliente.',
  appleWebApp: { capable: true, title: 'Fechou', statusBarStyle: 'default' },
  icons: { icon: '/icone-192.png', apple: '/icone-180.png' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#121212' }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}

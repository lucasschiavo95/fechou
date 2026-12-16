/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'web-push', 'pdfkit'],
  // A pasta .data (banco local de teste) nunca vai junto. Na Vercel o banco é sempre o Postgres (Neon),
  // então o banco local (PGlite, ~27 MB) também fica de fora das funções.
  outputFileTracingExcludes: { '*': ['.data/**', ...(process.env.VERCEL ? ['node_modules/@electric-sql/pglite/**'] : [])] },
  // O service worker precisa ser buscado de novo a cada visita, para as correções chegarem logo.
  async headers() {
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] }];
  },
};
export default nextConfig;

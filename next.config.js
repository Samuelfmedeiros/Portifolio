// @ts-check
const path = require('path');

/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Fix workspace root inference (stray pnpm-lock in home dir)
  outputFileTracingRoot: path.join(__dirname),

  // Os PDFs de public/ NÃO entram sozinhos no bundle da serverless function: sem isto
  // o fs.readFileSync(public/Samuel_Andrade_*.pdf) da rota /api/download-cv dá ENOENT
  // em produção e responde 404 "Currículo não encontrado" (medido 08/11/2026).
  outputFileTracingIncludes: {
    '/api/download-cv': ['./public/*.pdf'],
  },

  // Turbopack (Next.js 16 default) — webpack config removido, não é necessário
  turbopack: {},

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          {
            key: 'Content-Security-Policy',
            // FONTE ÚNICA da CSP em produção é vercel.json (ela sobrescreve este bloco
            // no Vercel). Este array existe só para dev/`next start` baterem com ela.
            // 'unsafe-inline' em script-src/style-src é EXCEÇÃO DOCUMENTADA — see
            // docs/adr/ADR-004-csp-unsafe-inline-excecao.md (Next 16 flight payloads +
            // 263 style attrs; nonce/hash mataria cache edge + ISR).
            // 15/09: removido 'unsafe-eval' (divergia do header servido; nada no build
            // Turbopack de produção depende dele).
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://fundingchoicesmessages.google.com https://www.googletagmanager.com https://www.google-analytics.com https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://capivara.seu.pet https://unpkg.com https://static.cloudflareinsights.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://www.googletagmanager.com https://www.google-analytics.com https://ep1.adtrafficquality.google https://avatars.githubusercontent.com https://*.googleusercontent.com https://api.qrserver.com https://lifelog.seu.pet https://lifelog-sepia.vercel.app",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://capivara.seu.pet https://skills.seu.pet https://api.github.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://*.adtrafficquality.google https://www.google-analytics.com",
              "frame-src 'self' https://googleads.g.doubleclick.net https://td.doubleclick.net https://fundingchoicesmessages.google.com https://ep2.adtrafficquality.google https://www.google.com",
              "form-action 'self'",
              "base-uri 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },

  // OpenPanel (self-host) via proxy same-origin: mantém CSP 'self' + COEP.
  // /api/hit: o beacon de visita vai pelo MESMO domínio e o rewrite repassa pro caixa da
  // loja. Cross-origin direto (skills.seu.pet) fazia a resposta ser barrada por COEP e
  // deixava um erro no console a cada visita — o POST chegava, mas o navegador reclamava.
  async rewrites() {
    return [
      { source: '/analytics/op1.js', destination: 'https://openpanel.seu.pet/op1.js' },
      { source: '/api/op/:path*', destination: 'https://openpanel.seu.pet/api/:path*' },
      { source: '/api/hit', destination: 'https://skills.seu.pet/api/hit' },
      // Capas da seção DO BLOG em mesma origem (medido 13/12/2026: <img> do
      // lifelog.seu.pet bloqueado por CORP same-site sob COEP require-corp —
      // naturalWidth=0 nas 4 capas). INTERNO: destino externo direto tomava
      // 403 error 1010 do Cloudflare (Browser Integrity) no fetch server-side;
      // a rota /api/covers-blog/<arquivo> busca com UA de navegador.
      { source: '/covers-blog/:path*', destination: '/api/covers-blog/:path*' },
    ];
  },

  // Otimização de imagens
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};

// basePath/assetPrefix — só define se BASE_PATH for string não vazia
const basePath = process.env.BASE_PATH;
if (basePath && basePath !== '') {
  nextConfig.basePath = basePath;
  nextConfig.assetPrefix = basePath;
}

module.exports = nextConfig;

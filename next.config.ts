import type { NextConfig } from 'next';

const extraDevOrigins = (process.env.MEQE_EXTRA_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)
  .map((host) => (host.startsWith('.') ? '*' + host : host));

const nextConfig: NextConfig = {
  // Sem o badge/indicador de desenvolvimento na tela.
  devIndicators: false,
  allowedDevOrigins: extraDevOrigins.length ? extraDevOrigins : undefined,
  distDir: process.env.MEQE_LOCAL_PGLITE === '1' ? '.next-pglite' : '.next',
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
          ...(process.env.NODE_ENV === 'production'
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { DM_Sans, Playfair_Display } from 'next/font/google';
import InstallPrompt from '@/components/InstallPrompt';
import RouteAnnouncer from '@/components/RouteAnnouncer';
import PageViewTracker from '@/components/PageViewTracker';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import './globals.css';

const sans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '700', '800'],
  display: 'swap',
});

const display = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_BASE_URL ?? 'http://localhost:3000'),
  title: 'Meqe Cine | Tupã',
  description: 'Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP. Rua Caingangs, 326 – Centro.',
  applicationName: 'Meqe Cine',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Meqe Cine',
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: 'Meqe Cine | Tupã',
    description: 'Escolha sua sessão, selecione seus lugares e faça sua pré-reserva no Meqe Cine de Tupã.',
    locale: 'pt_BR',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b0808',
};

const movieTheater = {
  '@context': 'https://schema.org',
  '@type': 'MovieTheater',
  name: 'Meqe Cine',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Rua Caingangs, 326',
    addressLocality: 'Tupã',
    addressRegion: 'SP',
    postalCode: '17600-070',
    addressCountry: 'BR',
  },
  sameAs: ['https://www.instagram.com/meqecine/', 'https://www.facebook.com/meqecine/'],
  telephone: '+55-14-3441-5632',
  priceRange: 'R$ 20–40',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // CSP nonces are request-specific, so HTML must render per request.
  await connection();
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const baseUrl = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  return (
    <html lang="pt-BR" className={sans.variable + ' ' + display.variable}>
      <body>
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ ...movieTheater, url: baseUrl, image: baseUrl + '/brand/logo-meqe.png' }) }}
        />
        {children}
        <PageViewTracker />
        <RouteAnnouncer />
        <InstallPrompt />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

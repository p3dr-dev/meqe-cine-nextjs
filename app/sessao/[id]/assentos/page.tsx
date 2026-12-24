import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SeatPicker from '@/components/SeatPicker';
import { FULL_PRICE_CENTS, getScreeningSummary } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';

function localDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const url = '/sessao/' + id + '/assentos';
  return {
    title: 'Escolha seus assentos | Meqe Cine',
    alternates: { canonical: url },
    openGraph: {
      title: 'Escolha seus assentos | Meqe Cine',
      description: 'Mapa de assentos e pré-reserva do Meqe Cine em Tupã.',
      url,
      locale: 'pt_BR',
      type: 'website',
    },
  };
}

export default async function SeatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let screening;
  try {
    screening = await getScreeningSummary(id);
  } catch (error) {
    if (error instanceof AppError && error.code === 'SCREENING_NOT_FOUND') notFound();
    throw error;
  }

  // Dados estruturados da sessão (Event + Offer) para buscadores.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const baseUrl = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  const eventLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: 'Sessão de ' + screening.title,
    startDate: screening.startsAt,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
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
    },
    offers: {
      '@type': 'Offer',
      price: (FULL_PRICE_CENTS / 100).toFixed(2),
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
      url: baseUrl + '/sessao/' + id + '/assentos',
    },
  };

  return (
    <>
      <SiteHeader back={{ href: '/', label: 'Programação' }} />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Assentos', path: '/sessao/' + id + '/assentos' }]} />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventLd) }}
      />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <Link className="back" href="/">← Programação</Link>
          <div className="eyebrow">{screening.title}</div>
          <h1 className="flow-title">Escolha seus assentos</h1>
          <p className="muted">{localDateTime(screening.startsAt)} · Sala única</p>
          <div className="steps">
            <span className="step active" aria-current="step">1 · Assentos</span>
            <span className="step">2 · Tipo de ingresso</span>
            <span className="step">3 · Bilheteria</span>
          </div>
        </div>
        <SeatPicker id={id} />
      </main>
      <SiteFooter />
    </>
  );
}

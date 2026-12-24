import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SeatPicker from '@/components/SeatPicker';
import { FULL_PRICE_CENTS, HALF_PRICE_CENTS, getScreeningSummary } from '@/lib/server/booking';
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
  const fallback: Metadata = {
    title: 'Escolha seus assentos | Meqe Cine',
    description: 'Mapa de assentos e pré-reserva do Meqe Cine em Tupã – SP. Inteira R$ 40 · Meia R$ 20; pagamento presencial na bilheteria. Escolha seus lugares.',
    alternates: { canonical: url },
    openGraph: {
      title: 'Escolha seus assentos | Meqe Cine',
      description: 'Mapa de assentos e pré-reserva do Meqe Cine em Tupã – SP. Inteira R$ 40 · Meia R$ 20; pagamento presencial na bilheteria. Escolha seus lugares.',
      url,
      locale: 'pt_BR',
      type: 'website',
    },
  };
  try {
    const screening = await getScreeningSummary(id);
    const startsAt = new Date(screening.startsAt);
    const dateShort = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(startsAt);
    const timeShort = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(startsAt);
    const suffix = ` · ${dateShort} ${timeShort} | Meqe Cine`;
    const filmTitle = screening.title.length + suffix.length > 60
      ? screening.title.slice(0, Math.max(0, 60 - suffix.length)).trimEnd()
      : screening.title;
    const title = filmTitle + suffix;
    const dateLong = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'full' }).format(startsAt);
    const describe = (film: string) =>
      `Sessão de ${film} em Tupã – SP, ${dateLong}. Escolha assentos e garanta sua pré-reserva. Inteira R$ ${FULL_PRICE_CENTS / 100} · Meia R$ ${HALF_PRICE_CENTS / 100}.`;
    let filmDesc = screening.title;
    let description = describe(filmDesc);
    while (description.length > 155 && filmDesc.length > 8) {
      filmDesc = filmDesc.slice(0, -1).trimEnd();
      description = describe(filmDesc);
    }
    if (description.length < 120) description += ' Bilheteria em Tupã – SP.';
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, locale: 'pt_BR', type: 'website' },
    };
  } catch {
    return fallback;
  }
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
    image: baseUrl + '/opengraph-image',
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
    organizer: { '@type': 'MovieTheater', name: 'Meqe Cine' },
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

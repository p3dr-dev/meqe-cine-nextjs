import type { Metadata } from 'next';
import { headers } from 'next/headers';
import MoviePoster from '@/components/MoviePoster';
import SessionSchedule from '@/components/SessionSchedule';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { FULL_PRICE_CENTS, getUpcomingScreenings } from '@/lib/server/booking';

export const metadata: Metadata = {
  title: 'Meqe Cine Tupã | Programação, ingressos e meia-entrada',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Meqe Cine Tupã | Programação, ingressos e meia-entrada',
    description: 'Programação, mapa de assentos e pré-reservas do Meqe Cine em Tupã – SP.',
    url: '/',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default async function Home() {
  // ItemList SSR da programação; sem banco configurado a home continua funcionando.
  let screenings: Awaited<ReturnType<typeof getUpcomingScreenings>> | undefined;
  try {
    screenings = await getUpcomingScreenings();
  } catch {
    screenings = undefined;
  }
  const available = screenings ?? [];
  const porTitulo = new Map<string, string[]>();
  for (const screening of available) {
    porTitulo.set(screening.title, [...(porTitulo.get(screening.title) ?? []), screening.startsAt]);
  }
  const emCartaz = [...porTitulo.entries()].map(([title, times]) => ({
    title,
    times: times.sort().map((time) =>
      new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(time)),
    ),
  }));
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const baseUrl = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  const itemList = available.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: available.map((screening, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Event',
            name: screening.title,
            startDate: screening.startsAt,
            image: baseUrl + '/opengraph-image',
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            offers: {
              '@type': 'Offer',
              price: (FULL_PRICE_CENTS / 100).toFixed(2),
              priceCurrency: 'BRL',
              availability: 'https://schema.org/InStock',
              url: baseUrl + '/sessao/' + screening.id + '/assentos',
            },
            organizer: { '@type': 'MovieTheater', name: 'Meqe Cine' },
            url: baseUrl + '/sessao/' + screening.id + '/assentos',
            location: { '@type': 'MovieTheater', name: 'Meqe Cine' },
          },
        })),
      }
    : null;

  return (
    <>
      <SiteHeader />
      {itemList && (
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
        />
      )}
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <section className="hero">
          <div>
            <div className="eyebrow">Uma experiência de cinema em Tupã</div>
            <h1>O próximo filme começa <span>aqui.</span></h1>
            <p className="lead">Escolha sua sessão, selecione seus lugares e avance para reservar. Uma sala, uma experiência feita para você.</p>
            <a className="btn" href="#sessoes">Escolher sessão <span>→</span></a>
            <p className="muted hero-note">Ingressos também disponíveis na bilheteria.</p>
          </div>
          <div className="poster cinema-poster" role="img" aria-label="Ilustração da marca Meqe Cine">
            <div className="cinema-poster-frame">
              <span>MEQE CINE · TUPÃ</span>
              <strong>SUA PRÓXIMA<br />SESSÃO<br />COMEÇA AQUI</strong>
              <small>PROGRAMAÇÃO NO SITE</small>
            </div>
          </div>
        </section>
        <section className="section" id="sessoes">
          <div className="eyebrow">Em cartaz</div>
          <h2>Programação de sessões</h2>
          <p className="muted">Sessões em Tupã · Sala única</p>
          <SessionSchedule initialScreenings={screenings} />
        </section>
        {emCartaz.length > 0 && (
          <section className="section" aria-labelledby="cartaz-titulo">
            <div className="eyebrow">Filmes em cartaz</div>
            <h2 id="cartaz-titulo">Cartaz da semana</h2>
            <p className="muted">Toque em um cartaz para escolher a sessão.</p>
            <div className="poster-grid">
              {emCartaz.map((filme) => (
                <a className="poster-card" key={filme.title} href="#sessoes">
                  <MoviePoster title={filme.title} subtitle={filme.times.length + (filme.times.length === 1 ? ' sessão' : ' sessões')} />
                  <span className="poster-times">{filme.times.slice(0, 4).join(' · ')}</span>
                </a>
              ))}
            </div>
          </section>
        )}
        <section className="section" aria-label="Informações do cinema">
          <div className="info-strip">
            <div className="info-card"><strong>Terça a domingo</strong><span>Dias de funcionamento</span></div>
            <div className="info-card"><strong>Inteira R$ 40 · Meia R$ 20</strong><span>Ingressos na bilheteria</span></div>
            <div className="info-card"><strong>Tupã – SP</strong><span>Rua Caingangs, 326 · Centro</span></div>
          </div>
        </section>
        <section className="section" aria-labelledby="como-funciona">
          <div className="eyebrow">Simples e rápido</div>
          <h2 id="como-funciona">Como funciona a pré-reserva</h2>
          <ol className="how-steps">
            <li><b>1</b><strong>Escolha a sessão</strong><span>Veja a programação e abra a sessão desejada.</span></li>
            <li><b>2</b><strong>Selecione assentos e ingressos</strong><span>Poltronas verdes estão livres; o dourado marca sua escolha.</span></li>
            <li><b>3</b><strong>Pré-reserve por 15 minutos</strong><span>Pague na bilheteria e retire os ingressos no local.</span></li>
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

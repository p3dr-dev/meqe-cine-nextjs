import PageLoading from '@/components/PageLoading';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { notFound } from 'next/navigation';
import TicketChooser from '@/components/TicketChooser';
import { getScreeningSummary } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';

function localDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}

export const metadata: Metadata = {
  title: 'Tipos de ingresso | Meqe Cine',
  robots: { index: false, follow: false },
};

export default async function TicketsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let screening;
  try {
    screening = await getScreeningSummary(id);
  } catch (error) {
    if (error instanceof AppError && error.code === 'SCREENING_NOT_FOUND') notFound();
    throw error;
  }

  return (
    <>
      <SiteHeader back={{ href: '/sessao/' + id + '/assentos', label: 'Assentos' }} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">{screening.title}</div>
          <h1 className="flow-title">Tipo de ingresso</h1>
          <p className="muted">{localDateTime(screening.startsAt)} · Escolha inteira ou meia para cada assento.</p>
          <div className="steps">
            <span className="step">1 · Assentos ✓</span>
            <span className="step active" aria-current="step">2 · Tipo de ingresso</span>
            <span className="step">3 · Bilheteria</span>
          </div>
        </div>
        <Suspense fallback={<PageLoading label="Carregando ingressos…" />}>
          <TicketChooser id={id} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

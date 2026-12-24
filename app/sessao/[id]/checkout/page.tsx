import PageLoading from '@/components/PageLoading';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { notFound } from 'next/navigation';
import CheckoutForm from '@/components/CheckoutForm';
import { getScreeningSummary } from '@/lib/server/booking';
import { AppError } from '@/lib/server/errors';

export const metadata: Metadata = {
  title: 'Finalizar reserva | Meqe Cine',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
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
      <SiteHeader back={{ href: '/sessao/' + id + '/ingressos', label: 'Ingressos' }} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Última etapa</div>
          <h1 className="flow-title">Confirmar pré-reserva</h1>
          <p className="muted">{screening.title}</p>
          <div className="steps">
            <span className="step">1 · Assentos ✓</span>
            <span className="step">2 · Tipo de ingresso ✓</span>
            <span className="step active" aria-current="step">3 · Bilheteria</span>
          </div>
        </div>
        <Suspense fallback={<PageLoading label="Carregando o resumo da reserva…" />}>
          <CheckoutForm id={id} title={screening.title} startsAt={screening.startsAt} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

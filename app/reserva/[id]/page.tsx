import Link from 'next/link';
import OrderStatus from '@/components/OrderStatus';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Sua reserva | Meqe Cine',
  robots: { index: false, follow: false },
};

export default async function ReservationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <SiteHeader />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <Link className="back" href="/">← Programação</Link>
        </div>
        <OrderStatus id={id} />
      </main>
      <SiteFooter />
    </>
  );
}

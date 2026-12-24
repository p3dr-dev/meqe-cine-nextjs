import type { Metadata } from 'next';
import Link from 'next/link';
import MyReservations from '@/components/MyReservations';
import SiteHeader from '@/components/SiteHeader';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Minhas reservas | Meqe Cine',
  alternates: { canonical: '/reserva' },
  openGraph: {
    title: 'Minhas reservas | Meqe Cine',
    description: 'Consulte suas reservas pelo código ou abra as salvas neste aparelho.',
    url: '/reserva',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default function MyOrdersPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Minhas reservas', path: '/reserva' }]} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <Link className="back" href="/">← Programação</Link>
          <div className="eyebrow">Painel do cliente</div>
          <h1 className="flow-title">Minhas reservas</h1>
          <p className="muted">Consulte uma reserva pelo código e veja as que foram salvas neste aparelho.</p>
          <p className="muted"><Link href="/ajuda#cancelo">Como cancelar ou recuperar o código</Link></p>
        </div>
        <MyReservations />
      </main>
      <SiteFooter />
    </>
  );
}

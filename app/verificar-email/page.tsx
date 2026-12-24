import type { Metadata } from 'next';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import VerifyEmailForm from '@/components/VerifyEmailForm';

export const metadata: Metadata = {
  title: 'Verificar e-mail | Meqe Cine',
  alternates: { canonical: '/verificar-email' },
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export default function VerificarEmailPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Verificar e-mail', path: '/verificar-email' }]} />
      <main className="wrap auth-page" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Sua conta</div>
          <h1 className="flow-title">Verificar e-mail</h1>
          <p className="muted">Confirmando o e-mail da sua conta.</p>
        </div>
        <VerifyEmailForm />
      </main>
      <SiteFooter />
    </>
  );
}

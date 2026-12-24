import type { Metadata } from 'next';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import ResetPasswordForm from '@/components/ResetPasswordForm';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Redefinir senha | Meqe Cine',
  alternates: { canonical: '/redefinir' },
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export default function RedefinirPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Redefinir senha', path: '/redefinir' }]} />
      <main className="wrap auth-page" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Sua conta</div>
          <h1 className="flow-title">Redefinir senha</h1>
          <p className="muted">Escolha a nova senha da sua conta.</p>
        </div>
        <ResetPasswordForm />
      </main>
      <SiteFooter />
    </>
  );
}

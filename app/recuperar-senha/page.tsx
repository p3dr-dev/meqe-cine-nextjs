import type { Metadata } from 'next';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import RecoveryRequestForm from '@/components/RecoveryRequestForm';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Recuperar senha | Meqe Cine',
  alternates: { canonical: '/recuperar-senha' },
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export default function RecuperarSenhaPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Recuperar senha', path: '/recuperar-senha' }]} />
      <main className="wrap auth-page" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Sua conta</div>
          <h1 className="flow-title">Esqueci minha senha</h1>
          <p className="muted">Informe o e-mail da conta para receber as instruções de recuperação.</p>
        </div>
        <RecoveryRequestForm />
      </main>
      <SiteFooter />
    </>
  );
}

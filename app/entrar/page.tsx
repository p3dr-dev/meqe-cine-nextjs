import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import AuthForm from '@/components/AuthForm';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata = {
  title: 'Entrar ou criar conta | Meqe Cine',
  alternates: { canonical: '/entrar' },
  robots: { index: false, follow: false },
};

export default function EntrarPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Entrar', path: '/entrar' }]} />
      <main className="wrap auth-page" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Sua conta</div>
          <h1 className="flow-title">Entrar ou criar conta</h1>
          <p className="muted">Acompanhe suas reservas e agilize o atendimento na bilheteria.</p>
          <p className="muted">Esqueceu sua senha? <a href="/ajuda#senha">Veja como agir</a>.</p>
        </div>
        <AuthForm />
      </main>
      <SiteFooter />
    </>
  );
}

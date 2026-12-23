import AccountPanel from '@/components/AccountPanel';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata = {
  title: 'Minha conta | Meqe Cine',
  robots: { index: false, follow: false },
};

export default function ContaPage() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Sua conta</div>
          <h1 className="flow-title">Minha conta</h1>
        </div>
        <AccountPanel />
      </main>
      <SiteFooter />
    </>
  );
}

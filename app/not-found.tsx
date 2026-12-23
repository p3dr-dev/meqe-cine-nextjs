import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <section className="section notfound">
          <div className="eyebrow">404</div>
          <h1 className="flow-title">Essa página saiu de cartaz.</h1>
          <p className="muted">O endereço não existe ou a sessão que você procura já encerrou.</p>
          <div className="session-actions">
            <Link className="btn" href="/">Ver programação</Link>
            <Link className="btn secondary" href="/reserva">Minhas reservas</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

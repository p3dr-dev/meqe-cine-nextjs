import Link from 'next/link';
import { cookies } from 'next/headers';
import { getUserFromCookieValue } from '@/lib/server/accounts';

interface SiteHeaderProps {
  back?: { href: string; label: string };
}

export default async function SiteHeader({ back }: SiteHeaderProps) {
  const user = await getUserFromCookieValue((await cookies()).get('meqe_user')?.value).catch(() => null);
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="top">
        <div className="wrap nav">
          <Link className="brand" href="/">
            <span className="logo brand-logo"><img src="/brand/logo-meqe.png" alt="" width={46} height={46} /></span>
            <span>MEQE CINE<small>TUPÃ · SP</small></span>
          </Link>
          <nav className="main-nav" aria-label="Navegação principal">
            <Link href="/#sessoes">Programação</Link>
            <Link href="/reserva">Minhas reservas</Link>
            <Link href="/admin">Equipe</Link>
            {back && (
              <Link className="nav-back" href={back.href}>
                <span aria-hidden="true">← </span>{back.label}
              </Link>
            )}
            <Link className="nav-account" href={user ? '/conta' : '/entrar'}>
              {user ? user.name.split(' ')[0] : 'Entrar'}
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

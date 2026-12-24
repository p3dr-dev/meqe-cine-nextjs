'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface MainNavProps {
  back?: { href: string; label: string };
  userFirstName: string | null;
}

export default function MainNav({ back, userFirstName }: MainNavProps) {
  const pathname = usePathname() ?? '';
  const accountHref = userFirstName ? '/conta' : '/entrar';
  const current = (href: string): 'page' | undefined => (pathname === href ? 'page' : undefined);
  const inSection = (href: string): 'page' | undefined =>
    pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined;

  return (
    <nav className="main-nav" aria-label="Navegação principal">
      <a href="/#sessoes" aria-current={current('/')}>Programação</a>
      <Link href="/reserva" aria-current={inSection('/reserva')}>Minhas reservas</Link>
      <Link href="/admin" aria-current={inSection('/admin')}>Equipe</Link>
      <Link href="/ajuda" aria-current={current('/ajuda')}>Ajuda</Link>
      {back && (
        <Link className="nav-back" href={back.href}>
          <span aria-hidden="true">← </span>{back.label}
        </Link>
      )}
      <Link className="nav-account" href={accountHref} aria-current={current(accountHref)}>
        {userFirstName ?? 'Entrar'}
      </Link>
    </nav>
  );
}

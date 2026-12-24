import Link from 'next/link';
import { cookies } from 'next/headers';
import { getUserFromCookieValue } from '@/lib/server/accounts';
import MainNav from './MainNav';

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
          <MainNav back={back} userFirstName={user ? user.name.split(' ')[0] : null} />
        </div>
      </header>
    </>
  );
}

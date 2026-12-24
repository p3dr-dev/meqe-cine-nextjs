import type { Metadata } from 'next';
import Link from 'next/link';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Política de privacidade | Meqe Cine',
  description: 'Como o Meqe Cine trata os dados das reservas: coleta, finalidade, retenção e contato do controlador.',
  alternates: { canonical: '/privacidade' },
  openGraph: {
    title: 'Política de privacidade | Meqe Cine',
    description: 'Como o Meqe Cine trata os dados das reservas: coleta, finalidade, retenção e contato do controlador.',
    url: '/privacidade',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default function PrivacidadePage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Política de privacidade', path: '/privacidade' }]} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Transparência</div>
          <h1 className="flow-title">Política de privacidade</h1>
          <p className="muted">Como o Meqe Cine trata os dados das reservas.</p>
          <p className="muted">Resumo rápido em <Link href="/ajuda#dados">Ajuda → Meus dados</Link>.</p>
        </div>
        <section className="panel privacy" aria-label="Política de privacidade">
          <h2>O que coletamos</h2>
          <ul>
            <li>Nome, telefone e, opcionalmente, e-mail informados na pré-reserva.</li>
            <li>Se você criar uma conta: nome, e-mail, telefone opcional e a senha (guardada apenas como hash scrypt, nunca em texto).</li>
            <li>Um código anônimo da origem da conexão (hash) para limitar abusos, apagado após 24 horas.</li>
            <li>Reservas consultadas ficam salvas apenas no seu aparelho (armazenamento local do navegador), sem envio ao servidor.</li>
          </ul>

          <h2>Para que usamos</h2>
          <ul>
            <li>Identificar a reserva na bilheteria e permitir contato sobre ela.</li>
            <li>Proteger o sistema contra reservas automatizadas em excesso.</li>
          </ul>

          <h2>O que não fazemos</h2>
          <ul>
            <li>Não processamos Pix ou cartão pelo site nesta versão: o pagamento é presencial na bilheteria.</li>
            <li>Não usamos cookies de rastreamento ou publicidade. Os únicos cookies são os de sessão da sua conta e da equipe do cinema (HttpOnly).</li>
          </ul>

          <h2>Retenção</h2>
          <ul>
            <li>Hash de origem e contadores de tentativas: removidos após 24 horas.</li>
            <li>Sessões de conta: expiram em 8 horas ou são encerradas no logout e na troca de senha; a conta permanece até você solicitar a exclusão.</li>
            <li>Pedidos e reservas: mantidos pelo prazo comercial definido pelo cinema para conferência, pagamento e emissão de ingressos.</li>
            <li>Reservas salvas no seu aparelho: até você removê-las em <Link className="link-button" href="/reserva">Minhas reservas</Link>.</li>
          </ul>

          <h2>Seus direitos (LGPD)</h2>
          <p>
            Em <Link className="link-button" href="/conta">Minha conta</Link> você pode baixar uma cópia dos seus dados em JSON
            ou excluir a própria conta. Pedidos já feitos permanecem no histórico do cinema para fins fiscais, sem seus
            dados pessoais. Também é possível solicitar acesso, correção ou exclusão presencialmente na bilheteria.
          </p>

          <h2>Controlador</h2>
          <p>
            Meqe Cine · Rua Caingangs, 326 – Centro · Tupã – SP · CEP 17600-070<br />
            Atendimento na bilheteria · Instagram <a className="link-button" href="https://www.instagram.com/meqecine/" target="_blank" rel="noreferrer">@meqecine</a>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

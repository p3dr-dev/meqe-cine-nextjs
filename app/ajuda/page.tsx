import type { Metadata } from 'next';
import Link from 'next/link';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Ajuda | Meqe Cine',
  description: 'Dúvidas sobre reserva, pagamento, meia-entrada, cancelamento e seus dados pessoais no Meqe Cine em Tupã.',
  alternates: { canonical: '/ajuda' },
  openGraph: {
    title: 'Ajuda | Meqe Cine',
    description: 'Dúvidas sobre reserva, pagamento, meia-entrada, cancelamento e seus dados pessoais no Meqe Cine em Tupã.',
    url: '/ajuda',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default function AjudaPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Ajuda', path: '/ajuda' }]} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Ajuda e contato</div>
          <h1 className="flow-title">Ajuda</h1>
          <p className="muted">Respostas rápidas sobre reserva, pagamento e seus dados.</p>
        </div>
        <section className="panel privacy" aria-label="Perguntas frequentes">
          <h2 id="custa">Quanto custa?</h2>
          <p>Inteira R$ 40 · Meia R$ 20 (conferir programação, sujeita a alterações).</p>

          <h2 id="reservo">Como reservo?</h2>
          <p>Escolha a sessão na Programação, marque as poltronas, confirme seus dados. Você tem 15 minutos para pagar na bilheteria. Pré-reserva não é ingresso.</p>

          <h2 id="pago">Como pago?</h2>
          <p>Somente presencial na bilheteria (dinheiro/cartão da bilheteria — confirmar formas aceitas na hora). O site não processa Pix nem cartão nesta versão.</p>

          <h2 id="expirou">Minha reserva expirou. E agora?</h2>
          <p>Os assentos voltaram para venda. Faça uma nova reserva na Programação ou na bilheteria, se ainda houver lugar.</p>

          <h2 id="cancelo">Como cancelo?</h2>
          <p>Logado: Minhas reservas → Cancelar (pré-reserva aguardando pagamento; assentos liberados na hora). Reserva paga ou de visitante: bilheteria.</p>

          <h2 id="codigo">Perdi meu código. Onde acho?</h2>
          <p>Logado: Minhas reservas lista as da conta. Neste aparelho: as salvas em Minhas reservas. Sem isso: bilheteria, com documento.</p>

          <h2 id="meia">Quem paga meia? Quais documentos?</h2>
          <p>Estudante (CIE/instituição/matrícula), 60+ (documento com foto e nascimento), PCD (+ acompanhante, laudo/cartão), ID Jovem 15–29. Documento digital oficial aceito. Cota: 40% da sessão. Sem comprovante, paga a diferença para a inteira na bilheteria. <Link href="/meia-entrada">Ver quem tem direito e os documentos aceitos</Link>.</p>

          <h2 id="senha">Esqueci minha senha</h2>
          <p>Logado: Minha conta → trocar senha. Se não consegue entrar, não compartilhe sua senha: procure a bilheteria. (Fluxo de recuperação online: em tratativa.)</p>

          <h2 id="dados">Meus dados (LGPD)</h2>
          <p>Logado: <Link href="/conta">Minha conta</Link> → baixar meus dados (JSON) ou excluir a conta. Ver a <Link href="/privacidade">Política de privacidade</Link>; presencialmente na bilheteria.</p>

          <h2 id="contato">Preciso falar com alguém</h2>
          <p>Bilheteria: Rua Caingangs, 326 – Centro, Tupã/SP 17600-070 · Ter–Dom · <a href="https://www.instagram.com/meqecine/" target="_blank" rel="noreferrer">Instagram</a>/<a href="https://www.facebook.com/meqecine/" target="_blank" rel="noreferrer">Facebook</a> @meqecine · atendimento na bilheteria.</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

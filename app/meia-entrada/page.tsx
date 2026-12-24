import type { Metadata } from 'next';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Meia-entrada em Tupã | Meqe Cine',
  description: 'Quem tem direito à meia-entrada e quais documentos são aceitos no Meqe Cine em Tupã.',
  alternates: { canonical: '/meia-entrada' },
  openGraph: {
    title: 'Meia-entrada em Tupã | Meqe Cine',
    description: 'Quem tem direito à meia-entrada e quais documentos são aceitos no Meqe Cine em Tupã.',
    url: '/meia-entrada',
    locale: 'pt_BR',
    type: 'website',
  },
};

export default function MeiaEntradaPage() {
  return (
    <>
      <SiteHeader />
      <BreadcrumbJsonLd items={[{ name: 'Início', path: '/' }, { name: 'Meia-entrada', path: '/meia-entrada' }]} />
      <main className="wrap" id="conteudo" tabIndex={-1}>
        <div className="flow-head">
          <div className="eyebrow">Política de meia-entrada</div>
          <h1 className="flow-title">Meia-entrada</h1>
          <p className="muted">Quem tem direito, quais documentos aceitamos e como funciona a conferência.</p>
        </div>
        <section className="panel privacy" aria-label="Política de meia-entrada">
          <h2>Quem tem direito</h2>
          <ul>
            <li>Estudantes matriculados, com carteira ou documento de identificação estudantil válido.</li>
            <li>Pessoas com 60 anos ou mais.</li>
            <li>Pessoas com deficiência e, quando necessário, o acompanhante.</li>
            <li>Jovens de baixa renda de 15 a 29 anos com ID Jovem válido.</li>
          </ul>

          <h2>Documentos aceitos</h2>
          <ul>
            <li>Estudante: carteira de estudante (CIE/UNE ou da instituição) ou documento oficial com comprovação de matrícula, físico ou digital.</li>
            <li>Idoso: RG, CNH ou documento oficial com foto e data de nascimento.</li>
            <li>PCD: cartão de beneficiário, laudo ou documento oficial que comprove a condição; o acompanhante apresenta a mesma comprovação.</li>
            <li>ID Jovem: aplicativo ou documento oficial do programa.</li>
          </ul>
          <p className="muted">O documento precisa estar válido, legível e com foto. Documentos digitais oficiais são aceitos.</p>

          <h2>Conferência na bilheteria e na portaria</h2>
          <ul>
            <li>A equipe confere a documentação antes de concluir o pagamento presencial.</li>
            <li>Sem comprovação, o ingresso é completado para a inteira na bilheteria.</li>
            <li>A cota de meia-entrada é limitada a 40% da capacidade de cada sessão.</li>
            <li>Na portaria, apresente o ingresso e o documento usado na compra.</li>
          </ul>

          <h2>Preços</h2>
          <p>Inteira R$ 40 · Meia R$ 20.</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

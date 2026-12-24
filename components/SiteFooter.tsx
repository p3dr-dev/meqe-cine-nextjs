import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <strong>Meqe Cine</strong>
          <p>Rua Caingangs, 326 – Centro<br />Tupã – SP · CEP 17600-070<br />(14) 3441-5632</p>
        </div>
        <div>
          <strong>Funcionamento</strong>
          <p>Terça a domingo<br />Inteira R$ 40 · Meia R$ 20<br />Ingressos na bilheteria</p>
        </div>
        <div>
          <strong>Redes</strong>
          <p>
            <a href="https://www.instagram.com/meqecine/" target="_blank" rel="noreferrer">Instagram @meqecine</a><br />
            <a href="https://www.facebook.com/meqecine/" target="_blank" rel="noreferrer">Facebook /meqecine</a>
          </p>
        </div>
        <div>
          <strong>Atalhos</strong>
          <p>
            <Link href="/reserva">Minhas reservas</Link><br />
            <Link href="/meia-entrada">Meia-entrada</Link><br />
            <Link href="/privacidade">Política de privacidade</Link><br />
            <Link href="/ajuda">Ajuda</Link><br />
            <Link href="/admin">Área da equipe</Link>
          </p>
        </div>
      </div>
      <div className="wrap footer-base">© {new Date().getFullYear()} Meqe Cine · Tupã – SP · Programação sujeita a alterações</div>
    </footer>
  );
}

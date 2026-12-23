import { ImageResponse } from 'next/og';

export const alt = 'Meqe Cine · Tupã – SP';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          background: 'linear-gradient(135deg,#120b0c 0%,#2a1214 55%,#0b0808 100%)',
          color: '#f8f3ef',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, letterSpacing: 12, color: '#ffb3a7' }}>MEQE CINE · TUPÃ</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', fontSize: 88, lineHeight: 1.05 }}>O próximo filme começa aqui.</div>
          <div style={{ display: 'flex', fontSize: 32, color: '#b8abab' }}>Programação · Mapa de assentos · Pré-reserva</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: '#b8abab' }}>
          <span>Rua Caingangs, 326 · Centro · Tupã – SP</span>
          <span style={{ color: '#ffb3a7' }}>Inteira R$ 40 · Meia R$ 20</span>
        </div>
      </div>
    ),
    { ...size },
  );
}

/** Cartaz tipografico deterministico (sem imagens externas nem direitos autorais). */

export function toneFor(title: string): number {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % 6;
}

export default function MoviePoster({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className={'movie-poster tone-' + toneFor(title)} role="img" aria-label={'Cartaz de ' + title}>
      <span className="movie-poster-brand">MEQE CINE</span>
      <strong>{title}</strong>
      {subtitle && <small>{subtitle}</small>}
      <span className="movie-poster-foot">TUPÃ · SP</span>
    </div>
  );
}

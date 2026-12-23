export default function PageLoading({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="panel loading-panel" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="muted">{label}</span>
    </div>
  );
}

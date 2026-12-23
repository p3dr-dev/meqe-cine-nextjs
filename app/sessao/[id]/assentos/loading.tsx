import PageLoading from '@/components/PageLoading';

export default function Loading() {
  return <main className="wrap" id="conteudo" tabIndex={-1}><PageLoading label="Carregando o mapa da sala…" /></main>;
}

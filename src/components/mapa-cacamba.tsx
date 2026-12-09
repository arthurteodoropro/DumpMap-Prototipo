import Link from 'next/link';
import type { Cacamba, PontoMapa } from '@/lib/data';
import DynamicMap from './dynamic-map';

export default function MapaCacamba({ cacamba, deslocamento, linkFrota = false }: {
  cacamba: Cacamba;
  deslocamento?: { destinoLat: number | null; destinoLng: number | null };
  linkFrota?: boolean;
}) {
  const temLocalizacao = cacamba.lat !== null && cacamba.lng !== null;
  const destino: PontoMapa | undefined =
    deslocamento && deslocamento.destinoLat !== null && deslocamento.destinoLng !== null
      ? [deslocamento.destinoLat, deslocamento.destinoLng]
      : undefined;

  if (!temLocalizacao && !destino) return <p className="subtle">Sem coordenadas registradas.</p>;

  return (
    <>
      {!temLocalizacao && <p className="subtle">O marcador indica o destino. A saída está sem coordenadas registradas.</p>}
      <DynamicMap key={cacamba.id} cacambas={[cacamba]} destino={destino} compacto />
      {linkFrota && temLocalizacao && (
        <Link className="btn secondary" href={'/mapa?codigo=' + cacamba.id}>Abrir mapa da frota</Link>
      )}
    </>
  );
}

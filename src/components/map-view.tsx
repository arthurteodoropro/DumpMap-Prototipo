'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { GeoJSON, MapContainer, Marker, Pane, Popup, ScaleControl, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { FeatureCollection } from 'geojson';
import { localizacaoCacamba, statusCacamba, type Cacamba, type PontoMapa } from '@/lib/data';
import StatusPill from './status';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';

const centroInicial: L.LatLngTuple = [-23.563, -46.66];
type EstadoRuas = 'carregando' | 'pronto' | 'indisponivel';

function Ruas({ onEstado }: { onEstado: (estado: EstadoRuas) => void }) {
  const map = useMap();

  useEffect(() => {
    const contexto = document.createElement('canvas').getContext('webgl2');
    if (!contexto) {
      onEstado('indisponivel');
      return;
    }
    contexto.getExtension('WEBGL_lose_context')?.loseContext();

    const camada = maplibreGL({
      style: 'https://tiles.openfreemap.org/styles/liberty',
      attributionControl: {
        customAttribution: '© <a href="https://openfreemap.org/">OpenFreeMap</a> · ' +
          '<a href="https://openmaptiles.org/">OpenMapTiles</a> · ' +
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    });
    camada.addTo(map);
    const mapaRuas = camada.getMaplibreMap();
    function indisponivel() {
      window.clearTimeout(limite);
      camada.remove();
      onEstado('indisponivel');
    }

    const limite = window.setTimeout(indisponivel, 15000);
    mapaRuas.on('error', () => {
      if (!mapaRuas.getStyle()?.sources.openmaptiles) indisponivel();
    });
    function confirmarRuas() {
      if (!mapaRuas.queryRenderedFeatures().some(feicao => feicao.source === 'openmaptiles')) return;
      window.clearTimeout(limite);
      mapaRuas.off('idle', confirmarRuas);
      onEstado('pronto');
    }
    mapaRuas.on('idle', confirmarRuas);

    return () => {
      window.clearTimeout(limite);
      if (map.hasLayer(camada)) camada.remove();
    };
  }, [map, onEstado]);

  return null;
}

const marcador = L.divIcon({
  html: '<span class="fleet-map-pin"></span>',
  className: 'fleet-map-marker',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const marcadorDestino = L.divIcon({
  html: '<span class="fleet-map-pin fleet-map-pin-destination"></span>',
  className: 'fleet-map-destination',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function SelecionarDestino({ selecionar }: { selecionar: (ponto: PontoMapa) => void }) {
  useMapEvents({
    click(evento) {
      const { lat, lng } = evento.latlng.wrap();
      selecionar([lat, lng]);
    },
  });
  return null;
}

function coordenadas(c: Cacamba): L.LatLngTuple | undefined {
  if (c.lat === null || c.lng === null || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return;
  if (Math.abs(c.lat) > 90 || Math.abs(c.lng) > 180) return;
  return [c.lat, c.lng];
}

function Enquadramento({ pontos, foco }: { pontos: L.LatLngTuple[]; foco?: L.LatLngTuple }) {
  const map = useMap();
  const enquadramentoAnterior = useRef('');
  useEffect(() => {
    const assinatura = JSON.stringify(foco ? [foco] : pontos);
    if (assinatura === enquadramentoAnterior.current) return;
    enquadramentoAnterior.current = assinatura;

    const posicao = foco ?? (pontos.length === 1 ? pontos[0] : undefined);
    if (posicao) map.setView(posicao, 14);
    else if (pontos.length > 1) map.fitBounds(L.latLngBounds(pontos), { padding: [28, 28], maxZoom: 15 });
  }, [map, pontos, foco]);
  return null;
}

export default function MapView({ cacambas, compacto = false, destino, selecionarDestino }: {
  cacambas: Cacamba[];
  compacto?: boolean;
  destino?: PontoMapa;
  selecionarDestino?: (ponto: PontoMapa) => void;
}) {
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('Todas');
  const [codigo, setCodigo] = useState(() => new URLSearchParams(window.location.search).get('codigo'));
  const [limites, setLimites] = useState<FeatureCollection>();
  const [estadoRuas, setEstadoRuas] = useState<EstadoRuas>('carregando');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/mapa-limites.geojson', { signal: controller.signal })
      .then(resposta => resposta.ok ? resposta.json() : undefined)
      .then(dados => { if (dados) setLimites(dados); })
      .catch(() => { /* A grade e os marcadores continuam disponíveis. */ });
    return () => controller.abort();
  }, []);

  const itens = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return cacambas.filter(c => (status === 'Todas' || c.status === status) &&
      [c.id, c.cliente, c.endereco, c.bairro].join(' ').toLowerCase().includes(termo));
  }, [busca, cacambas, status]);
  const posicoes = useMemo(() => itens.flatMap(c => {
    const posicao = coordenadas(c);
    return posicao ? [{ cacamba: c, posicao }] : [];
  }), [itens]);
  const pontos = useMemo(() => posicoes.map(item => item.posicao), [posicoes]);
  const selecionada = itens.find(c => c.id === codigo);
  const foco = selecionada && coordenadas(selecionada);
  const pontosExibidos = destino && !selecionarDestino ? [...pontos, destino] : pontos;

  return (
    <>
      {!compacto && <div className="fleet-map-filters">
        <input className="search" aria-label="Buscar por caçamba ou endereço"
          placeholder="Buscar por caçamba ou endereço" value={busca} onChange={e => setBusca(e.target.value)} />
        <select className="search" aria-label="Filtrar por status" value={status} onChange={e => setStatus(e.target.value)}>
          {['Todas', ...statusCacamba].map(opcao => <option key={opcao}>{opcao}</option>)}
        </select>
      </div>}
      <div className={compacto ? "map-preview" : "map-layout"}>
        <div>
          <div className="map-area">
            <MapContainer center={centroInicial} zoom={11} className="fleet-map" scrollWheelZoom={false}>
              {limites && (
                <Pane name="limites-locais" style={{ zIndex: 180 }}>
                  <GeoJSON data={limites} interactive={false} attribution="Limites cartográficos: Natural Earth"
                    style={feicao => ({
                      color: '#a8aea3', weight: 1,
                      fillColor: '#f8f7ee', fillOpacity: feicao?.properties?.nivel === 'pais' ? .65 : 0,
                    })} />
                </Pane>
              )}
              <Ruas onEstado={setEstadoRuas} />
              <Enquadramento pontos={pontosExibidos} foco={destino && !selecionarDestino ? undefined : foco} />
              {selecionarDestino && <SelecionarDestino selecionar={selecionarDestino} />}
              {destino && (
                <Marker position={destino} icon={marcadorDestino} title="Destino" alt="Destino">
                  <Popup>Destino</Popup>
                </Marker>
              )}
              <ScaleControl imperial={false} />
              {posicoes.map(({ cacamba: c, posicao }) => (
                <Marker key={c.id} position={posicao} icon={marcador} title={c.id} alt={c.id}
                  eventHandlers={{ click: () => setCodigo(c.id) }}>
                  <Popup><strong>{c.id}</strong><br />{localizacaoCacamba(c)}</Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
          <p className="subtle fleet-map-note" role="status">
            {estadoRuas === 'carregando' && 'Carregando mapa de ruas…'}
            {estadoRuas === 'pronto' && !compacto && 'Últimas posições registradas.'}
            {estadoRuas === 'indisponivel' && (compacto
              ? 'Mapa de ruas indisponível. Os pontos continuam visíveis na grade geográfica.'
              : 'Mapa de ruas indisponível. Selecione uma caçamba para abrir a posição no Google Maps.')}
          </p>
        </div>
        {!compacto && <div className="fleet-map-sidebar">
          {selecionada && (
            <section className="card">
              <h2>{selecionada.id} <StatusPill status={selecionada.status} /></h2>
              <p>{localizacaoCacamba(selecionada)}</p>
              {foco ? (
                <p className="subtle">Coordenadas: {foco[0].toFixed(5)}, {foco[1].toFixed(5)}</p>
              ) : <p className="subtle">Sem coordenadas registradas.</p>}
              <div className="field-tools">
                <Link href={'/cacambas/' + selecionada.id} className="btn secondary">Ver detalhes</Link>
                {foco && (
                  <a className="btn secondary" target="_blank" rel="noopener noreferrer"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(foco.join(','))}`}>
                    Abrir no Google Maps
                  </a>
                )}
              </div>
            </section>
          )}
          <section className="card">
            <h2>Caçambas</h2>
            <p>{posicoes.length} no mapa · {itens.length - posicoes.length} sem coordenadas</p>
            {codigo && <button type="button" className="link fleet-map-reset" onClick={() => setCodigo(null)}>Ver todas no mapa</button>}
            {!itens.length && <p>Nenhuma caçamba encontrada.</p>}
            <ul className="fleet-map-list">
              {itens.map(c => (
                <li key={c.id}>
                  <button type="button" aria-pressed={selecionada?.id === c.id} onClick={() => setCodigo(c.id)}>
                    <strong>{c.id}</strong><span>{localizacaoCacamba(c)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>}
      </div>
    </>
  );
}

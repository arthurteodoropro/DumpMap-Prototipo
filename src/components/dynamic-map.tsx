'use client';

import dynamic from 'next/dynamic';
import type MapViewComponent from './map-view';
import type { ComponentProps } from 'react';

const MapView = dynamic(() => import('./map-view'), {
  ssr: false,
  loading: () => <p className="card map-loading" role="status">Carregando mapa…</p>,
});

export default function DynamicMap(props: ComponentProps<typeof MapViewComponent>) {
  return (
    <div className={props.compacto ? 'embedded-map' : undefined}>
      <MapView {...props} />
    </div>
  );
}

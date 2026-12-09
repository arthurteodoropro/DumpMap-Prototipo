'use client';

import { useState } from 'react';

export default function Gps({ onLocalizando }: { onLocalizando: (localizando: boolean) => void }) {
  const [coordenadas, setCoordenadas] = useState<GeolocationCoordinates>();
  const [aviso, setAviso] = useState('');
  const [localizando, setLocalizando] = useState(false);

  function mudarLocalizando(valor: boolean) {
    setLocalizando(valor);
    onLocalizando(valor);
  }

  function localizar() {
    if (!navigator.geolocation) {
      setAviso('GPS indisponível neste navegador.');
      return;
    }
    mudarLocalizando(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setCoordenadas(coords);
      setAviso('Coordenadas adicionadas ao registro.');
      mudarLocalizando(false);
    }, () => {
      setAviso('Não foi possível obter as coordenadas. Confira a permissão do GPS.');
      mudarLocalizando(false);
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  return (
    <>
      <input type="hidden" name="lat" value={coordenadas?.latitude ?? ''} />
      <input type="hidden" name="lng" value={coordenadas?.longitude ?? ''} />
      <div className="field-tools">
        <button className="btn secondary" type="button" disabled={localizando} onClick={localizar}>
          {localizando ? 'Obtendo localização…' : 'Anexar localização do GPS'}
        </button>
        {coordenadas && <button className="btn secondary" type="button" onClick={() => {
          setCoordenadas(undefined);
          setAviso('Coordenadas removidas.');
        }}>Remover GPS</button>}
      </div>
      {aviso && <p role="status">{aviso}</p>}
    </>
  );
}

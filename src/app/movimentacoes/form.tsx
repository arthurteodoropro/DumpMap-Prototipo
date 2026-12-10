'use client';

import { useActionState, useState } from 'react';
import DynamicMap from '@/components/dynamic-map';
import { statusCacamba, type Cacamba, type PontoMapa } from '@/lib/data';
import { salvarChegada, salvarSaida } from './actions';
import Gps from '@/components/gps';

export function SaidaForm({ cacamba, origem }: { cacamba: Cacamba; origem: string }) {
  const [erro, action, pendente] = useActionState(salvarSaida.bind(null, cacamba.id, origem), '');
  const [endereco, setEndereco] = useState(cacamba.enderecoEntrega ?? '');
  const [mapaAberto, setMapaAberto] = useState(false);
  const [ponto, setPonto] = useState<PontoMapa>();
  return (
    <form className="card field" action={action}>
      <h2>Nova movimentação</h2>
      <div><strong>Local de saída</strong><p>{origem}</p></div>
      <label className="field">Endereço de destino
        <input name="destino" placeholder="Endereço da sede, obra ou outro ponto"
          value={endereco} onChange={evento => setEndereco(evento.target.value)} maxLength={200} required={!ponto} />
      </label>
      <input type="hidden" name="destinoLat" value={ponto?.[0] ?? ''} />
      <input type="hidden" name="destinoLng" value={ponto?.[1] ?? ''} />
      <div className="field-tools">
        <button className="btn secondary" type="button" aria-expanded={mapaAberto} onClick={() => setMapaAberto(!mapaAberto)}>
          {mapaAberto ? 'Ocultar mapa' : 'Escolher destino no mapa'}
        </button>
        {ponto && <button className="btn secondary" type="button" onClick={() => setPonto(undefined)}>Remover ponto</button>}
      </div>
      {mapaAberto && (
        <>
          <p>Toque ou clique no mapa para marcar o destino. O endereço escrito é opcional quando um ponto é selecionado.</p>
          <DynamicMap cacambas={[cacamba]} destino={ponto} selecionarDestino={setPonto} compacto />
        </>
      )}
      {ponto && <p role="status">Destino marcado · {ponto[0].toFixed(5)}, {ponto[1].toFixed(5)}</p>}
      <label className="route-checkbox"><input type="checkbox" name="sede" /> O destino é a sede</label>
      {erro && <p role="alert">{erro}</p>}
      <button className="btn" disabled={pendente}>{pendente ? 'Salvando…' : 'Registrar saída'}</button>
    </form>
  );
}

export function ChegadaForm({ codigo, id, origem, destino, sede, podeAlterarStatus }: {
  codigo: string; id: number; origem: string; destino: string; sede: boolean; podeAlterarStatus: boolean;
}) {
  const [erro, action, pendente] = useActionState(salvarChegada.bind(null, codigo, id), '');
  const [localizando, setLocalizando] = useState(false);

  return (
    <form className="card field" action={action}>
      <h2>Movimentação em andamento</h2>
      <div><strong>Saída</strong><p>{origem}</p></div>
      <div><strong>{sede ? 'Destino · Sede' : 'Destino'}</strong><p>{destino}</p></div>
      {sede && <p>Na chegada à sede, a caçamba ficará disponível.</p>}
      {!sede && podeAlterarStatus && (
        <label className="field">Status na chegada
          <select name="status" defaultValue="Locada" required>
            {statusCacamba.filter(status => status !== 'Em transporte').map(status => <option key={status}>{status}</option>)}
          </select>
        </label>
      )}
      <Gps onLocalizando={setLocalizando} />
      {erro && <p role="alert">{erro}</p>}
      <button className="btn" disabled={pendente || localizando}>{pendente ? 'Salvando…' : 'Confirmar chegada'}</button>
    </form>
  );
}

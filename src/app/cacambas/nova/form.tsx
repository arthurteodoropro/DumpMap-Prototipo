'use client';

import { useActionState, useCallback, useState } from 'react';
import Gps from '@/components/gps';
import LeitorCodigo from '@/components/leitor-codigo';
import { salvarCacamba } from './actions';

export default function CadastroForm() {
  const [error, action, pending] = useActionState(salvarCacamba, '');

  const [codigo, setCodigo] = useState('');
  const [endereco, setEndereco] = useState('');
  const [localizando, setLocalizando] = useState(false);
  const [gps, setGps] = useState<GeolocationCoordinates>();
  const [aviso, setAviso] = useState('');
  const preencherCodigo = useCallback((leitura: string) => {
    setCodigo(leitura);
    setAviso('Confira o código lido antes de salvar.');
  }, []);

  return (
    <form className="card" action={action}>
      <h2>Novo equipamento</h2>
      <div className="form-grid">
        <label className="field">Código
          <input name="codigo" placeholder="CAC-009" required maxLength={32}
            value={codigo} onChange={e => { setCodigo(e.target.value); setAviso(''); }}
            autoCapitalize="characters" autoComplete="off" pattern="[A-Za-z0-9][A-Za-z0-9\-]{0,31}" />
        </label>
        <label className="field">Endereço atual
          <input name="endereco" placeholder="Rua, número e bairro ou ponto de referência"
            value={endereco} onChange={e => setEndereco(e.target.value)} required={!gps} maxLength={200} />
        </label>
      </div>
      <LeitorCodigo aoLer={preencherCodigo} />
      {aviso && <p className="camera-notice" role="status">{aviso}</p>}
      <Gps onLocalizando={setLocalizando} onCoordenadas={setGps} rotulo="Usar minha localização" />
      {error && <p role="alert">{error}</p>}
      <button className="btn" style={{ marginTop: 16 }} disabled={pending || localizando}>
        {pending ? 'Salvando…' : 'Salvar caçamba'}
      </button>
    </form>
  );
}

'use client';

import { useActionState, useState } from 'react';
import { statusCacamba } from '@/lib/data';
import { salvarRegistroCampo } from './actions';
import Gps from '@/components/gps';

export default function Registro({ codigo, data, hora }: { codigo: string; data: string; hora: string }) {
  const [erro, action, pendente] = useActionState(salvarRegistroCampo.bind(null, codigo), '');
  const [localizando, setLocalizando] = useState(false);

  return (
    <form className="card field" action={action}>
      <h2>Atualizar status e localização</h2>
      <label className="field">Status da caçamba
        <select name="status" defaultValue="" required>
          <option value="" disabled>Selecione o status</option>
          {statusCacamba.map(status => <option key={status}>{status}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <label className="field">Data<input type="date" name="data" defaultValue={data} required /></label>
        <label className="field">Hora de Brasília<input type="time" name="hora" defaultValue={hora} required /></label>
      </div>
      <label className="field">Local<input name="local" placeholder="Endereço ou ponto de referência" maxLength={200} required /></label>
      <Gps onLocalizando={setLocalizando} />
      {erro && <p role="alert">{erro}</p>}
      <button className="btn" disabled={pendente || localizando}>{pendente ? 'Salvando…' : 'Salvar registro'}</button>
    </form>
  );
}

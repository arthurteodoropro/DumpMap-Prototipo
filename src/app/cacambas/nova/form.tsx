'use client';

import { useActionState } from 'react';
import { salvarCacamba } from './actions';

export default function CadastroForm() {
  const [error, action, pending] = useActionState(salvarCacamba, '');

  return (
    <form className="card" action={action}>
      <h2>Novo equipamento</h2>
      <div className="form-grid">
        <label className="field">Código
          <input name="codigo" placeholder="CAC-009" required maxLength={32} />
        </label>
        <label className="field">Capacidade (m³)
          <input name="volume" type="number" step="any" min="0" placeholder="5" required />
        </label>
        <label className="field">Status
          <select name="status" defaultValue="Disponível">
            <option>Disponível</option>
            <option>Manutenção</option>
          </select>
        </label>
        <label className="field">Pátio ou endereço
          <input name="endereco" placeholder="Pátio central" required maxLength={200} />
        </label>
        <label className="field">Bairro (opcional)
          <input name="bairro" maxLength={100} />
        </label>
        <label className="field">Latitude (opcional)
          <input name="latitude" type="number" step="any" min="-90" max="90" />
        </label>
        <label className="field">Longitude (opcional)
          <input name="longitude" type="number" step="any" min="-180" max="180" />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="btn" style={{ marginTop: 16 }} disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar caçamba'}
      </button>
    </form>
  );
}

'use client';

import { useActionState, useState } from 'react';
import type { Cacamba } from '@/lib/data';
import { salvarLocacao } from './actions';

export default function LocacaoForm({ disponiveis, codigo }: {
  disponiveis: Pick<Cacamba, 'id'>[];
  codigo: string;
}) {
  const [error, action, pending] = useActionState(salvarLocacao, '');
  const [cliente, setCliente] = useState('');
  const [cacambaId, setCacambaId] = useState(codigo);
  const [endereco, setEndereco] = useState('');

  if (!disponiveis.length) {
    return <div className="card"><p>Nenhuma caçamba disponível para transporte.</p></div>;
  }

  return (
    <form className="card" action={action}>
      <div className="form-grid">
        <label className="field">Cliente
          <input name="cliente" value={cliente} onChange={e => setCliente(e.target.value)} required maxLength={120} />
        </label>
        <label className="field">Caçamba
          <select name="cacambaId" value={cacambaId} onChange={e => setCacambaId(e.target.value)} required>
            <option value="">Selecione uma caçamba</option>
            {disponiveis.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
          </select>
        </label>
        <label className="field">Endereço de entrega
          <input name="enderecoEntrega" value={endereco} onChange={e => setEndereco(e.target.value)} required maxLength={200} />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={pending} style={{ marginTop: 16 }}>
        {pending ? 'Salvando…' : 'Transportar'}
      </button>
    </form>
  );
}

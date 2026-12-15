'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Cacamba } from '@/lib/data';
import StatusPill from './status';

const filtros = [
  ['Todas', 'Todas'],
  ['Locada', 'Locadas'],
  ['Disponível', 'Disponíveis'],
  ['Em transporte', 'Em transporte'],
  ['Manutenção', 'Manutenção'],
];

export default function CacambasTable({ cacambas }: { cacambas: Cacamba[] }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Todas');
  const items = cacambas.filter(c => (status === 'Todas' || c.status === status) &&
    [c.id, c.cliente, c.endereco, c.bairro].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <div className="tabs" role="group" aria-label="Filtrar caçambas por status">
        {filtros.map(([valor, rotulo]) => (
          <button type="button" key={valor} onClick={() => setStatus(valor)}
            className={status === valor ? 'tab selected' : 'tab'} aria-pressed={status === valor}>
            {rotulo} {valor === 'Todas' ? cacambas.length : cacambas.filter(c => c.status === valor).length}
          </button>
        ))}
      </div>
      <input className="search" type="search" aria-label="Buscar por código, cliente ou endereço"
        placeholder="Código, cliente ou endereço" value={query}
        onChange={e => setQuery(e.target.value)} style={{ marginBottom: 16 }} />
      <div className="table-wrap fleet-table" role="region" aria-label="Lista de caçambas" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Caçamba</th>
              <th scope="col">Status</th>
              <th scope="col">Cliente</th>
              <th scope="col">Localização</th>
              <th scope="col"><span className="sr-only">Detalhes</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map(c => (
              <tr key={c.id}>
                <td><Link className="link" href={'/cacambas/' + c.id}>{c.id}</Link></td>
                <td><StatusPill status={c.status} /></td>
                <td><span className="mobile-label" aria-hidden="true">Cliente</span>{c.cliente || '—'}</td>
                <td><span className="mobile-label" aria-hidden="true">Localização</span>{c.endereco}<div className="subtle">{c.bairro}</div></td>
                <td>
                  <Link className="table-action" href={'/cacambas/' + c.id} aria-label={'Ver detalhes da caçamba ' + c.id}>
                    <ChevronRight size={18} aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="subtle table-summary" role="status">
          {items.length ? `Mostrando ${items.length} de ${cacambas.length} caçambas.` : 'Nenhuma caçamba encontrada.'}
        </p>
      </div>
    </>
  );
}

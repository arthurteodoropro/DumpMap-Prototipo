import Link from 'next/link';
import AppLayout from '@/components/layout';
import { resumo } from '@/lib/data';
import { listarCacambas, listarRetiradas } from '@/lib/frota';

export const dynamic = 'force-dynamic';

export default function Dashboard() {
  const frota = listarCacambas();
  const status = ['Locada', 'Disponível', 'Em transporte', 'Manutenção'];
  const metricas = resumo.map((item, i) => ({
    ...item,
    value: i === 0 ? frota.length : frota.filter(c => c.status === status[i - 1]).length,
  }));
  metricas[1].detail = 'Caçambas em locação';

  const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const retiradas = listarRetiradas();
  const atrasadas = retiradas.filter(r => r.retiradaPrevista < hoje);

  return (
    <AppLayout>
      <div className="heading">
        <div>
          <h1>Painel geral</h1>
          <p>Uma visão clara de toda a sua operação.</p>
        </div>
        <Link href="/locacoes/nova" className="btn">＋ Nova locação</Link>
      </div>
      <div className="subtle" style={{ marginBottom: 12 }}>Sua frota em números</div>
      <div className="cards">
        {metricas.map((m, i) => (
          <div key={m.label} className={'card metric ' + (i === 0 ? 'featured' : '')}>
            <div className="subtle" style={{ color: i === 0 ? '#e7d3c6' : undefined }}>{m.label}</div>
            <strong>{m.value}</strong>
            <small>{m.detail}</small>
          </div>
        ))}
      </div>
      <div className="split">
        <section className="card">
          <h2>Distribuição da frota</h2>
          <div style={{ display: 'flex', height: 12, borderRadius: 5, overflow: 'hidden', marginBottom: 24 }}>
            {['#713d28', '#c69072', '#f85a15', '#bbb7b3'].map((cor, i) => (
              <div key={cor} style={{ background: cor, flex: metricas[i + 1].value }} />
            ))}
          </div>
          {metricas.slice(1).map(m => (
            <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', fontSize: 13 }}>
              <span>{m.label}</span><strong>{m.value}</strong>
            </div>
          ))}
        </section>
        <section className="card">
          <h2>Retiradas atrasadas</h2>
          {atrasadas.length === 0 && <p className="subtle">Nenhuma retirada atrasada.</p>}
          {atrasadas.map(r => (
            <p key={r.cacambaId}>
              <Link className="link" href={'/cacambas/' + r.cacambaId}>{r.cacambaId} · {r.cliente}</Link>
              <br /><span className="subtle">{r.dataFormatada}</span>
            </p>
          ))}
        </section>
      </div>
      <section className="card">
        <h2>Agenda de retiradas</h2>
        {retiradas.length === 0 ? <p className="subtle">Nenhuma retirada registrada.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr><th>Data prevista</th><th>Caçamba</th><th>Cliente</th><th>Endereço de entrega</th><th>Situação</th></tr>
              </thead>
              <tbody>
                {retiradas.map(r => (
                  <tr key={r.cacambaId}>
                    <td>{r.dataFormatada}</td>
                    <td><Link className="link" href={'/cacambas/' + r.cacambaId}>{r.cacambaId}</Link></td>
                    <td>{r.cliente}</td>
                    <td>{r.enderecoEntrega}</td>
                    <td><span className="pill">{r.retiradaPrevista < hoje ? 'Atrasada' : 'Agendada'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppLayout>
  );
}

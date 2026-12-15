import { exigirConta } from '@/lib/sessao-operador';
import Link from 'next/link';
import { MapPinned, Truck } from 'lucide-react';
import StatusPill from '@/components/status';
import AtualizacaoFrota from '@/components/atualizacao-frota';
import { etapas, formatarHorario } from '@/lib/movimentacoes';
import AppLayout from '@/components/layout';
import { resumo } from '@/lib/data';
import { listarCacambas, listarMovimentacoes, listarRegistrosCampo } from '@/lib/frota';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  await exigirConta('admin');

  const [frota, registros, movimentos] = await Promise.all([
    listarCacambas(), listarRegistrosCampo(), listarMovimentacoes(),
  ]);
  const recentes = [
    ...registros.slice(0, 5).map(registro => ({
      chave: 'campo-' + registro.id,
      codigo: registro.codigo,
      evento: registro.evento ?? 'Atualização de campo',
      local: registro.evento ? `${registro.origem} → ${registro.destino}` : registro.local,
      status: registro.status ?? registro.carga,
      horario: registro.horario,
      responsavel: registro.responsavel,
    })),
    ...movimentos.map(registro => ({
      chave: `${registro.locacaoId}-${registro.etapa}`,
      codigo: registro.codigo,
      evento: etapas[registro.etapa - 1].titulo,
      local: null,
      status: etapas[registro.etapa - 1].status,
      horario: registro.registradaEm,
      responsavel: registro.responsavel,
    })),
  ].sort((a, b) => b.horario.localeCompare(a.horario)).slice(0, 5);
  const status = ['Locada', 'Disponível', 'Em transporte', 'Manutenção'];
  const metricas = resumo.map((item, i) => ({
    ...item,
    value: i === 0 ? frota.length : frota.filter(c => c.status === status[i - 1]).length,
  }));
  const total = frota.length;
  const cores = ['--status-locada', '--status-disponivel', '--status-transporte', '--status-manutencao'];
  const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
  const distribuicao = metricas.slice(1).map((metrica, i) => ({
    ...metrica,
    cor: `var(${cores[i]})`,
    proporcao: total ? metrica.value / total : 0,
  }));
  const fatias = distribuicao.filter(item => item.value > 0).map((item, i, fatias) => {
    const anterior = fatias.slice(0, i).reduce((soma, fatia) => soma + fatia.value, 0);
    const inicio = anterior / total;
    const acumulado = anterior + item.value;
    return `${item.cor} ${inicio * 100}% ${(acumulado / total) * 100}%`;
  });
  const codigosAtivos = new Set(frota.map(cacamba => cacamba.id));

  return (
    <AppLayout>
      <AtualizacaoFrota />
      <div className="heading">
        <div>
          <h1>Painel geral</h1>
          <p>Status da frota e registros de campo.</p>
        </div>
        <Link href="/locacoes/nova" className="btn"><Truck size={17} aria-hidden="true" /> Transportar</Link>
      </div>
      <section className="card fleet-overview" aria-labelledby="frota-titulo">
        <header className="fleet-overview-header">
          <h2 id="frota-titulo">Resumo da frota</h2>
          <Link href="/mapa" className="btn secondary"><MapPinned size={17} aria-hidden="true" /> Ver no mapa</Link>
        </header>
        <dl className="metrics">
          {metricas.map((metrica, i) => (
            <div key={metrica.label} className={i === 0 ? 'metric featured' : 'metric'}>
              <dt>{metrica.label}</dt>
              <dd>{metrica.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="split">
        <section className="card">
          <h2>Distribuição da frota</h2>
          {total === 0 ? <p>Nenhuma caçamba cadastrada na frota.</p> : (
            <figure className="fleet-distribution" aria-label="Distribuição das caçambas por status">
              <div className="fleet-pie" aria-hidden="true"
                style={{ background: fatias.length === 1 ? distribuicao.find(item => item.value > 0)?.cor : `conic-gradient(${fatias.join(', ')})` }} />
              <figcaption className="fleet-legend">
                <ul>
                  {distribuicao.map(item => (
                    <li key={item.label}>
                      <span className="fleet-swatch" style={{ backgroundColor: item.cor }} aria-hidden="true" />
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                      <span className="subtle">{percentual.format(item.proporcao)}</span>
                    </li>
                  ))}
                </ul>
              </figcaption>
            </figure>
          )}
        </section>
        <section className="card">
          <h2>Últimas movimentações</h2>
          {!recentes.length && <p>Nenhuma movimentação registrada.</p>}
          {recentes.length > 0 && (
            <ul className="recent-movements">
              {recentes.map(r => (
                <li className="team-member" key={r.chave}>
                  <div>
                    {codigosAtivos.has(r.codigo)
                      ? <Link className="link" href={'/cacambas/' + r.codigo}>{r.codigo}</Link>
                      : <strong>{r.codigo}</strong>}
                    <span> · {r.evento}</span>
                    {r.local && <p>{r.local}</p>}
                  </div>
                  <div className="movement-meta">
                    <StatusPill status={r.status} />
                    <div className="subtle"><time dateTime={r.horario}>{formatarHorario(r.horario)}</time> · {r.responsavel}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

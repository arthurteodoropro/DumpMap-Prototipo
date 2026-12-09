import { exigirConta } from '@/lib/sessao-operador';
import Link from 'next/link';
import AtualizacaoFrota from '@/components/atualizacao-frota';
import { etapas, formatarHorario } from '@/lib/movimentacoes';
import AppLayout from '@/components/layout';
import { resumo } from '@/lib/data';
import { listarCacambas, listarMovimentacoes, listarRegistrosCampo } from '@/lib/frota';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const conta = await exigirConta('admin');

  const frota = listarCacambas(conta.empresa);
  const recentes = [
    ...listarRegistrosCampo(conta.empresa).slice(0, 5).map(registro => ({
      chave: 'campo-' + registro.id,
      codigo: registro.codigo,
      evento: registro.evento ?? 'Atualização de campo',
      local: registro.evento ? `${registro.origem} → ${registro.destino}` : registro.local,
      status: registro.status ?? registro.carga,
      horario: registro.horario,
      responsavel: registro.responsavel,
    })),
    ...listarMovimentacoes(conta.empresa).map(registro => ({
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
  metricas[1].detail = 'Caçambas em locação';

  const total = frota.length;
  const cores = ['#713d28', '#527c59', '#e76a22', '#84716a'];
  const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
  let acumulado = 0;
  const distribuicao = metricas.slice(1).map((metrica, i) => {
    const inicio = total ? acumulado / total : 0;
    acumulado += metrica.value;
    return {
      ...metrica,
      cor: cores[i],
      inicio,
      fim: total ? acumulado / total : 0,
      proporcao: total ? metrica.value / total : 0,
    };
  });
  const fatias = distribuicao
    .filter(item => item.value > 0)
    .map(item => `${item.cor} ${item.inicio}turn ${item.fim}turn`)
    .join(', ');
  const corUnica = distribuicao.find(item => item.value === total)?.cor;
  const codigosAtivos = new Set(frota.map(cacamba => cacamba.id));

  return (
    <AppLayout empresaNome={conta.empresaNome}>
      <AtualizacaoFrota />
      <div className="heading">
        <div>
          <h1>Painel geral</h1>
          <p>Status da frota e registros de campo.</p>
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
          {total === 0 ? <p>Nenhuma caçamba cadastrada na frota.</p> : (
            <figure className="fleet-distribution" aria-label="Distribuição das caçambas por status">
              <div className="fleet-pie" style={{ background: corUnica ?? `conic-gradient(${fatias})` }} aria-hidden="true" />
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
                    <span className="pill">{r.status}</span>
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

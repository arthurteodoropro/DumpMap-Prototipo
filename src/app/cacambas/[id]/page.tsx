import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, History, MapPin, Truck, UserRound } from 'lucide-react';
import MapaCacamba from '@/components/mapa-cacamba';
import AppLayout from '@/components/layout';
import AtualizacaoFrota from '@/components/atualizacao-frota';
import StatusPill from '@/components/status';
import { localizacaoCacamba } from '@/lib/data';
import { buscarCacamba, buscarDeslocamentoAtivo, listarMovimentacoes, listarRegistrosCampo, temLocacaoAtiva } from '@/lib/frota';
import { etapas, formatarHorario } from '@/lib/movimentacoes';
import { exigirConta } from '@/lib/sessao-operador';
import EditarCacamba from './editar';

export default async function Detalhe({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const conta = await exigirConta('admin');
  const { id } = await params;
  const { aviso } = await searchParams;
  const cacamba = buscarCacamba(conta.empresa, id);
  if (!cacamba) notFound();

  const temLocacao = temLocacaoAtiva(conta.empresa, id);
  const deslocamento = buscarDeslocamentoAtivo(conta.empresa, id);
  const historico = [
    ...listarRegistrosCampo(conta.empresa, id).map(registro => ({
      chave: 'campo-' + registro.id,
      titulo: registro.evento ?? registro.status ?? registro.carga,
      status: registro.evento ? registro.status : null,
      local: registro.evento ? `${registro.origem} → ${registro.destino}` : registro.local,
      horario: registro.horario,
      responsavel: registro.responsavel,
    })),
    ...listarMovimentacoes(conta.empresa, id).map(movimentacao => ({
      chave: `${movimentacao.locacaoId}-${movimentacao.etapa}`,
      titulo: etapas[movimentacao.etapa - 1].titulo,
      status: etapas[movimentacao.etapa - 1].status,
      local: null,
      horario: movimentacao.registradaEm,
      responsavel: movimentacao.responsavel,
    })),
  ].sort((a, b) => b.horario.localeCompare(a.horario));

  return (
    <AppLayout>
      <AtualizacaoFrota />
      <div className="container-detail">
        <Link className="link container-back" href="/cacambas"><ArrowLeft size={16} aria-hidden="true" /> Caçambas</Link>
        <header className="card container-summary">
          <div>
            <div className="container-title">
              <h1>Caçamba {cacamba.id}</h1>
              <StatusPill status={cacamba.status} />
            </div>
            {cacamba.atualizadaEm && (
              <p>Último registro em <time dateTime={cacamba.atualizadaEm}>{formatarHorario(cacamba.atualizadaEm)}</time></p>
            )}
          </div>
          <div className="container-actions">
            <Link href={'/movimentacoes?codigo=' + id} className="btn">Movimentar</Link>
            <EditarCacamba key={id} codigo={id} podeExcluir={!temLocacao && !deslocamento} />
            {cacamba.status === 'Disponível' && !temLocacao && !deslocamento && (
              <Link href={'/locacoes/nova?codigo=' + id} className="btn secondary">Transportar</Link>
            )}
          </div>
        </header>

        {aviso === 'editado' && <p role="status">Código atualizado.</p>}
        <div className="container-detail-grid">
          <div className="container-detail-column">
            <section className="card container-info">
              <h2><MapPin size={18} aria-hidden="true" /> Última localização registrada</h2>
              <p className="container-location">{localizacaoCacamba(cacamba) || 'Localização ainda não registrada'}</p>
              <MapaCacamba cacamba={cacamba} deslocamento={deslocamento} linkFrota />
            </section>

            {deslocamento && (
              <section className="card container-info container-route">
                <h2><Truck size={18} aria-hidden="true" /> Trajeto em andamento</h2>
                <dl>
                  <div><dt>Saída</dt><dd>{deslocamento.origem}</dd></div>
                  <div><dt>{deslocamento.sede ? 'Destino · Sede' : 'Destino'}</dt><dd>{deslocamento.destino}</dd></div>
                </dl>
              </section>
            )}

            <section className="card container-info">
              <h2><UserRound size={18} aria-hidden="true" /> Cliente e locação</h2>
              {cacamba.cliente || cacamba.enderecoEntrega ? (
                <dl>
                  {cacamba.cliente && <div><dt>Cliente</dt><dd>{cacamba.cliente}</dd></div>}
                  {cacamba.enderecoEntrega && <div><dt>Endereço de entrega</dt><dd>{cacamba.enderecoEntrega}</dd></div>}
                </dl>
              ) : <p>Nenhum cliente ou locação vinculada.</p>}
            </section>
          </div>

          <section className="card container-info">
            <h2><History size={18} aria-hidden="true" /> Histórico de movimentações</h2>
            {historico.length ? (
              <ol className="timeline container-history">
                {historico.map(item => (
                  <li className="timeline-item" key={item.chave}>
                    <div className="container-event">
                      <strong>{item.titulo}</strong>
                      {item.status && <StatusPill status={item.status} />}
                    </div>
                    {item.local && <p>{item.local}</p>}
                    <div className="subtle">
                      <time dateTime={item.horario}>{formatarHorario(item.horario)}</time> · {item.responsavel}
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p>Nenhuma movimentação registrada.</p>}
          </section>
        </div>

      </div>
    </AppLayout>
  );
}

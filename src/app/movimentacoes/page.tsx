import Link from 'next/link';
import MapaCacamba from '@/components/mapa-cacamba';
import AppLayout from '@/components/layout';
import StatusPill from '@/components/status';
import { buscarCacamba, buscarCacambaPeloNumero, buscarDeslocamentoAtivo, listarMovimentacoes, listarRegistrosCampo } from '@/lib/frota';
import { localizacaoCacamba } from '@/lib/data';
import { etapas, formatarHorario } from '@/lib/movimentacoes';
import { exigirConta } from '@/lib/sessao-operador';
import Consulta from './consulta';
import { ChegadaForm, SaidaForm } from './form';
import Registro from './registro';

export default async function Movimentacoes({ searchParams }: {
  searchParams: Promise<{ codigo?: string | string[]; numero?: string | string[]; aviso?: string | string[] }>;
}) {
  const conta = await exigirConta();
  const admin = conta.perfil === 'admin';
  const params = await searchParams;
  const codigo = typeof params.codigo === 'string' ? params.codigo.trim().toUpperCase() : '';
  const numero = typeof params.numero === 'string' && /^\d{1,32}$/.test(params.numero) ? params.numero : '';
  const leitura = numero ? buscarCacambaPeloNumero(conta.empresa, numero) : undefined;
  const cacamba = leitura
    ? leitura.cacamba
    : /^[A-Z0-9][A-Z0-9-]{0,31}$/.test(codigo) ? buscarCacamba(conta.empresa, codigo) : undefined;
  const deslocamento = cacamba ? buscarDeslocamentoAtivo(conta.empresa, cacamba.id) : undefined;
  const historico = admin && cacamba ? listarMovimentacoes(conta.empresa, cacamba.id) : [];
  const registros = admin && cacamba ? listarRegistrosCampo(conta.empresa, cacamba.id) : [];
  const agora = new Date();
  const data = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora);
  const localizacao = cacamba ? localizacaoCacamba(cacamba) : '';
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(agora);

  return (
    <AppLayout campo={!admin}>
      <div className="heading">
        <div><h1>Movimentações</h1><p>Consulte a caçamba e registre o que aconteceu em campo.</p></div>
      </div>
      <Consulta key={numero ? 'numero-' + numero : codigo} codigo={cacamba?.id ?? (numero || codigo)} />
      {params.aviso === 'saida' && <p className="field-notice" role="status">Saída registrada.</p>}
      {params.aviso === 'chegada' && <p className="field-notice" role="status">Chegada confirmada.</p>}
      {params.aviso === 'registrado' && <p className="field-notice" role="status">Registro salvo.</p>}
      {leitura?.ambigua && <p role="alert">Mais de uma caçamba corresponde ao número {numero}. Digite o código completo.</p>}
      {numero && !cacamba && !leitura?.ambigua && <p role="alert">Nenhuma caçamba corresponde ao número {numero}. Confira o número ou digite o código completo.</p>}
      {!numero && codigo && !cacamba && <p role="alert">Nenhuma caçamba encontrada com esse código.</p>}
      {cacamba && (
        <div className={admin ? "split" : "field-result"}>
          <div>
            <section className="card" style={{ marginBottom: 18 }}>
              <h2>
                {admin ? <Link className="link" href={'/cacambas/' + cacamba.id}>{cacamba.id}</Link> : cacamba.id}{' '}
                <StatusPill status={cacamba.status} />
              </h2>
              <p className="field-notice">{localizacao ? `Última localização registrada · ${localizacao}` : 'Localização ainda não registrada'}</p>
              <MapaCacamba cacamba={cacamba} deslocamento={deslocamento} />
            </section>
            {deslocamento ? (
              <ChegadaForm key={deslocamento.id} codigo={cacamba.id} {...deslocamento} podeAlterarStatus={admin} />
            ) : (
              <>
                <SaidaForm key={cacamba.id + (cacamba.atualizadaEm ?? '')} cacamba={cacamba} origem={localizacao} />
                {admin && <details className="card" style={{ marginTop: 18 }}>
                  <summary>Editar informações</summary>
                  <Registro key={cacamba.id + (cacamba.atualizadaEm ?? '')} codigo={cacamba.id} data={data} hora={hora} />
                </details>}
              </>
            )}
          </div>
          {admin && <div>
            <section className="card">
              <h2>Histórico de movimentações</h2>
              <div className="timeline">
                {registros.map(item => (
                  <div className="timeline-item" key={item.id}>
                    {item.evento ? (
                      <>{item.evento} · {item.status}<div>{item.origem} → {item.destino}</div></>
                    ) : <>{item.status ?? item.carga} · {item.local}</>}
                    <div className="subtle">{formatarHorario(item.horario)} · Responsável: {item.responsavel}</div>
                  </div>
                ))}
                {historico.map(item => (
                  <div className="timeline-item" key={item.locacaoId + '-' + item.etapa}>
                    {etapas[item.etapa - 1].titulo}
                    <div className="subtle">{formatarHorario(item.registradaEm)} · Responsável: {item.responsavel}</div>
                  </div>
                ))}
              </div>
              {!historico.length && !registros.length && <p className="subtle">Nenhuma movimentação registrada.</p>}
            </section>
          </div>}
        </div>
      )}
    </AppLayout>
  );
}

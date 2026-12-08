import { exigirConta } from '@/lib/sessao-operador';
import Link from 'next/link';
import AppLayout from '@/components/layout';
import { listarCacambasDisponiveis } from '@/lib/frota';
import LocacaoForm from './form';

export const dynamic = 'force-dynamic';

export default async function NovaLocacao({ searchParams }: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  const conta = await exigirConta('admin');

  const { codigo } = await searchParams;
  const disponiveis = listarCacambasDisponiveis(conta.empresa);
  const selecionada = disponiveis.find(c => c.id === codigo);

  return (
    <AppLayout empresaNome={conta.empresaNome}>
      <div className="heading">
        <div>
          <h1>Nova locação</h1>
          <p>Selecione uma caçamba e informe o endereço de entrega.</p>
        </div>
        <Link className="btn secondary" href="/dashboard">← Voltar</Link>
      </div>
      <LocacaoForm disponiveis={disponiveis} codigo={selecionada?.id ?? ''} />
    </AppLayout>
  );
}

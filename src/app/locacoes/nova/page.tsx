import Link from 'next/link';
import AppLayout from '@/components/layout';
import { listarCacambasDisponiveis } from '@/lib/frota';
import LocacaoForm from './form';

export const dynamic = 'force-dynamic';

export default async function NovaLocacao({ searchParams }: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  const { codigo } = await searchParams;
  const disponiveis = listarCacambasDisponiveis();
  const selecionada = disponiveis.find(c => c.id === codigo);

  return (
    <AppLayout>
      <div className="heading">
        <div>
          <h1>Nova locação</h1>
          <p>Selecione uma caçamba e agende a retirada.</p>
        </div>
        <Link className="btn secondary" href="/dashboard">← Voltar</Link>
      </div>
      <LocacaoForm disponiveis={disponiveis} codigo={selecionada?.id ?? ''} />
    </AppLayout>
  );
}

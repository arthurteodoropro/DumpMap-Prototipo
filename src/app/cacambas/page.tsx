import { Plus } from 'lucide-react';
import Link from 'next/link';
import AtualizacaoFrota from '@/components/atualizacao-frota';
import CacambasTable from '@/components/cacambas-table';
import AppLayout from '@/components/layout';
import { listarCacambas } from '@/lib/frota';
import { exigirConta } from '@/lib/sessao-operador';

export default async function Cacambas({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const conta = await exigirConta('admin');
  const { aviso } = await searchParams;
  return (
    <AppLayout>
      <AtualizacaoFrota />
      <div className="heading">
        <div><h1>Caçambas</h1><p>Acompanhe a disponibilidade e o status da sua frota.</p></div>
        <Link className="btn" href="/cacambas/nova"><Plus size={18} aria-hidden="true" /> Cadastrar caçamba</Link>
      </div>
      {aviso === 'retirada' && <p className="field-notice" role="status">Caçamba retirada da frota.</p>}
      <CacambasTable cacambas={listarCacambas(conta.empresa)} />
    </AppLayout>
  );
}

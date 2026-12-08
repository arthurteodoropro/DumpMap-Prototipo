import { exigirConta } from '@/lib/sessao-operador';
import Link from 'next/link';
import AppLayout from '@/components/layout';
import CadastroForm from './form';

export default async function Nova() {
  const conta = await exigirConta('admin');

  return (
    <AppLayout empresaNome={conta.empresaNome}>
      <div className="heading">
        <div>
          <h1>Cadastrar caçamba</h1>
          <p>Adicione um equipamento à frota.</p>
        </div>
        <Link className="btn secondary" href="/cacambas">← Voltar</Link>
      </div>
      <CadastroForm />
    </AppLayout>
  );
}

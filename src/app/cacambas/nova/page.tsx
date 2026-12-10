import { exigirConta } from '@/lib/sessao-operador';
import Link from 'next/link';
import AppLayout from '@/components/layout';
import CadastroForm from './form';

export default async function Nova() {
  await exigirConta('admin');

  return (
    <AppLayout>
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

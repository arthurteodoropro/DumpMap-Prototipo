import Link from 'next/link';
import { sair } from '@/app/login/actions';
import AppLayout from '@/components/layout';
import { exigirConta } from '@/lib/sessao-operador';

export default async function Perfil() {
  const conta = await exigirConta();
  const funcionario = conta.perfil === 'funcionario';

  return (
    <AppLayout empresaNome={conta.empresaNome} campo={funcionario}>
      <div className="heading">
        <h1>Meu perfil</h1>
        <Link href="/movimentacoes" className="btn">Nova movimentação</Link>
      </div>
      <dl className="card profile-details">
        {conta.nome && <div><dt>Nome</dt><dd>{conta.nome}</dd></div>}
        <div><dt>E-mail</dt><dd className="profile-email">{conta.email}</dd></div>
        <div><dt>Empresa</dt><dd>{conta.empresaNome}</dd></div>
        <div><dt>Tipo de acesso</dt><dd>{funcionario ? 'Funcionário' : 'Administrador'}</dd></div>
      </dl>
      <form action={sair} className="profile-signout">
        <button className="btn secondary">Sair</button>
      </form>
    </AppLayout>
  );
}

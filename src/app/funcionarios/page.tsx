import AppLayout from '@/components/layout';
import { exigirConta, listarFuncionarios } from '@/lib/sessao-operador';
import { adicionarFuncionario, retirarFuncionario } from './actions';

const avisos = {
  invalido: 'Confira os dados do funcionário.',
  duplicado: 'Já existe uma conta com esse e-mail.',
  cadastrado: 'Funcionário cadastrado.',
  retirado: 'Acesso do funcionário removido.',
};

export default async function Funcionarios({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const conta = await exigirConta('admin');
  const funcionarios = listarFuncionarios(conta.empresa);
  const { aviso } = await searchParams;

  return (
    <AppLayout empresaNome={conta.empresaNome}>
      <div className="heading"><h1>Funcionários</h1></div>
      {aviso && Object.hasOwn(avisos, aviso) && <p role="status">{avisos[aviso as keyof typeof avisos]}</p>}
      <div className="split">
        <form className="card field" action={adicionarFuncionario}>
          <h2>Cadastrar funcionário</h2>
          <label className="field">Nome<input name="nome" required maxLength={100} /></label>
          <label className="field">E-mail<input name="email" type="email" required maxLength={254} /></label>
          <label className="field">Senha inicial<input name="senha" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label>
          <button className="btn">Cadastrar funcionário</button>
        </form>
        <section className="card">
          <h2>Equipe cadastrada</h2>
          {!funcionarios.length && <p>Nenhum funcionário cadastrado.</p>}
          {funcionarios.map(({ nome, email }) => (
            <div className="team-member" key={email}>
              <div><strong>{nome}</strong><p>{email}</p></div>
              <form action={retirarFuncionario}>
                <input type="hidden" name="email" value={email} />
                <button className="btn secondary" aria-label={'Retirar acesso de ' + nome}>Retirar acesso</button>
              </form>
            </div>
          ))}
        </section>
      </div>
    </AppLayout>
  );
}

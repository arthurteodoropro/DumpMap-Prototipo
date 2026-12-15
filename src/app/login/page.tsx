import { Wordmark } from '@/components/brand';
import { redirect } from 'next/navigation';
import { contaLogada } from '@/lib/sessao-operador';
import LoginForm from './form';
import './login.css';

export default async function Login() {
  const conta = await contaLogada();
  if (conta) redirect(conta.perfil === 'admin' ? '/dashboard' : '/movimentacoes');

  return (
    <main className="login">
      <header className="login-intro">
        <p className="login-tagline">Gestão de caçambas</p>
        <p className="login-description">Acompanhe a frota, da entrega à retirada.</p>
      </header>
      <div className="login-stage">
        <Wordmark />
        <iframe
          className="login-model"
          src="/login/cacamba-3d.html?v=88392da2"
          title="Caçamba de entulho laranja em 3D"
        />
      </div>
      <LoginForm suporte={process.env.DUMPMAP_SUPORTE_EMAIL} />
    </main>
  );
}

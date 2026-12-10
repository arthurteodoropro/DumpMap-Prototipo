import { redirect } from 'next/navigation';
import { contaLogada } from '@/lib/sessao-operador';
import Brand from '@/components/brand';
import LoginForm from './form';
import './login.css';

export default async function Login() {
  const conta = await contaLogada();
  if (conta) redirect(conta.perfil === 'admin' ? '/dashboard' : '/movimentacoes');

  return (
    <main className="login">
      <aside className="login-brand-panel">
        <Brand />
        <div className="login-intro">
          <p className="login-tagline">Gestão de caçambas</p>
          <p className="login-description">Acompanhe a frota, da entrega à retirada.</p>
        </div>
      </aside>
      <LoginForm suporte={process.env.DUMPMAP_SUPORTE_EMAIL} />
    </main>
  );
}

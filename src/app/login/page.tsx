import { redirect } from 'next/navigation';
import { contaLogada } from '@/lib/sessao-operador';
import LoginForm from './form';
import './login.css';

export default async function Login() {
  const conta = await contaLogada();
  if (conta) redirect(conta.perfil === 'admin' ? '/dashboard' : '/movimentacoes');

  return (
    <main className="login">
      <aside className="login-brand-panel">
        <div className="login-brand">DUMPMAP<span>.</span></div>
        <div className="login-intro">
          <p className="login-eyebrow">Gestão de caçambas</p>
          <p className="login-tagline">Sua operação,<br />no lugar certo.</p>
          <p className="login-description">Gerencie locações, entregas e retiradas.<br />Tudo em um só lugar, sem complicação.</p>
        </div>
      </aside>
      <LoginForm suporte={process.env.DUMPMAP_SUPORTE_EMAIL} />
    </main>
  );
}

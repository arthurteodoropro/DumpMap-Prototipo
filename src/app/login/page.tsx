import { redirect } from 'next/navigation';
import { contaLogada } from '@/lib/sessao-operador';
import LoginForm from './form';
import './login.css';

function DumpsterIllustration() {
  return (
    <svg className="login-dumpster" viewBox="0 0 760 390" role="img" aria-label="Caçamba laranja sob um holofote" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dumpster-front" x1="0" y1="0" x2="0.85" y2="1">
          <stop stopColor="#ff831c" />
          <stop offset=".45" stopColor="#ee5809" />
          <stop offset="1" stopColor="#a62d05" />
        </linearGradient>
        <linearGradient id="dumpster-rim" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffab43" />
          <stop offset=".35" stopColor="#db520a" />
          <stop offset="1" stopColor="#852408" />
        </linearGradient>
        <linearGradient id="dumpster-edge" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#421407" />
          <stop offset=".15" stopColor="#c44709" />
          <stop offset=".8" stopColor="#f36b11" />
          <stop offset="1" stopColor="#7c1d03" />
        </linearGradient>
        <filter id="dumpster-shadow" x="-20%" y="-80%" width="140%" height="300%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <pattern id="dumpster-grain" width="91" height="73" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="19" r="1.5" fill="#381a0d" opacity=".6" />
          <circle cx="49" cy="45" r="2" fill="#431706" opacity=".5" />
          <circle cx="70" cy="9" r="1.1" fill="#ffb060" opacity=".45" />
          <path d="M18 54l22 -3M62 27l12 4" stroke="#68240a" strokeWidth="1.2" opacity=".3" />
        </pattern>
      </defs>
      <ellipse cx="380" cy="352" rx="310" ry="22" fill="#000" opacity=".85" filter="url(#dumpster-shadow)" />
      <g strokeLinejoin="round">
        <path d="M70 99H619L706 196H674L558 339H201L78 196H50V174H70Z" fill="url(#dumpster-edge)" stroke="#632307" strokeWidth="7" />
        <path d="M83 106H614L691 186H664L552 326H207L94 186H83Z" fill="url(#dumpster-front)" stroke="#ab3d09" strokeWidth="3" />
        <path d="M83 106H614L691 186H83Z" fill="#e55b0e" opacity=".72" />
        <path d="M83 106H614L691 186H83Z" fill="url(#dumpster-grain)" opacity=".75" />
        <path d="M94 188H665L552 326H207Z" fill="url(#dumpster-grain)" opacity=".9" />
        <path d="M82 104H618L700 190H50V176H82Z" fill="none" stroke="#5d1e06" strokeWidth="5" />
        <path d="M58 177H682L705 196H49V177Z" fill="url(#dumpster-rim)" stroke="#5a1c07" strokeWidth="4" />
        <path d="M80 93H619L633 106H77Z" fill="url(#dumpster-rim)" stroke="#622108" strokeWidth="3" />
        <path d="M290 108V176M473 108V176" stroke="#72290b" strokeWidth="4" opacity=".66" />
        <path d="M296 109V176M479 109V176" stroke="#ff9c43" strokeWidth="1.5" opacity=".35" />
        <path d="M613 105L683 178" fill="none" stroke="#ffad46" strokeWidth="3" opacity=".5" />
        <path d="M75 198H672" stroke="#5d1c06" strokeWidth="3" opacity=".6" />
        <path d="M167 201v26h26v-26m355 0v26h26v-26" fill="none" stroke="#74300e" strokeWidth="5" />
        <path d="M173 200v20h15v-20m367 0v20h14v-20" fill="none" stroke="#f3852b" strokeWidth="2" opacity=".65" />
        <path d="M207 327H552" stroke="#401607" strokeWidth="6" />
      </g>
      <g fill="#3b1c10" opacity=".55">
        <circle cx="108" cy="101" r="2.5" /><circle cx="335" cy="101" r="2" /><circle cx="606" cy="101" r="2.5" />
        <circle cx="106" cy="184" r="2.4" /><circle cx="330" cy="184" r="2.4" /><circle cx="580" cy="184" r="2.4" />
        <circle cx="252" cy="252" r="2" /><circle cx="457" cy="269" r="1.8" />
      </g>
    </svg>
  );
}

export default async function Login() {
  const conta = await contaLogada();
  if (conta) redirect(conta.perfil === 'admin' ? '/dashboard' : '/movimentacoes');

  return (
    <main className="login">
      <section className="login-stage" aria-label="Apresentação DumpMap">
        <div className="login-curtain login-curtain-left" aria-hidden="true" />
        <div className="login-curtain login-curtain-right" aria-hidden="true" />
        <div className="login-spotlight" aria-hidden="true" />
        <div className="login-stage-floor" aria-hidden="true" />
        <div className="login-stage-message">
          <h2>Gestão de caçambas</h2>
          <p>Acompanhe a frota, da entrega à retirada.</p>
          <span className="login-message-rule" aria-hidden="true" />
        </div>
        <div className="login-stage-hero">
          <span className="login-stage-wordmark" aria-hidden="true">DumpMap</span>
          <DumpsterIllustration />
        </div>
      </section>
      <LoginForm suporte={process.env.DUMPMAP_SUPORTE_EMAIL} />
    </main>
  );
}

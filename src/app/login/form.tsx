'use client';

import { useActionState, useRef, useState } from 'react';
import { entrar } from './actions';

const ajuda = {
  contato: ['Fale com a gente', 'Procure a pessoa responsável pelo DumpMap na sua empresa.'],
  senha: ['Esqueci minha senha', 'Solicite à administração da sua empresa a renovação do acesso.'],
  conta: ['Comece aqui', 'Peça à administração da sua empresa para cadastrar seu e-mail e fornecer a senha inicial.'],
};

export default function LoginForm({ suporte }: { suporte?: string }) {
  const [erro, action, pending] = useActionState(entrar, '');
  const [mostrar, setMostrar] = useState(false);
  const [assunto, setAssunto] = useState<keyof typeof ajuda>('contato');
  const dialog = useRef<HTMLDialogElement>(null);

  function abrir(tipo: keyof typeof ajuda) {
    setAssunto(tipo);
    dialog.current?.showModal();
  }

  return (
    <section className="login-access">
      <div className="login-help">Precisa de ajuda? <button onClick={() => abrir('contato')}>Fale com a gente</button></div>
      <div className="login-content">
        <h1>Entrar no DumpMap</h1>
        <form action={action}>
          <label className="login-field" htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" placeholder="voce@empresa.com.br"
            required autoComplete="username" maxLength={254} />
          <label className="login-field" htmlFor="senha">Senha</label>
          <div className="login-password">
            <input id="senha" name="senha" type={mostrar ? 'text' : 'password'} placeholder="Digite sua senha"
              required autoComplete="current-password" maxLength={128} />
            <button type="button" onClick={() => setMostrar(!mostrar)}>{mostrar ? 'Ocultar' : 'Mostrar'}</button>
          </div>
          <div className="login-options">
            <label><input name="lembrar" type="checkbox" /> Manter conectado</label>
            <button type="button" onClick={() => abrir('senha')}>Esqueci minha senha</button>
          </div>
          {erro && <p className="login-error" role="alert">{erro}</p>}
          <button className="btn login-submit" disabled={pending}>{pending ? 'Entrando…' : 'Entrar na minha conta'}</button>
        </form>
        <p className="login-signup">Ainda não tem uma conta? <button onClick={() => abrir('conta')}>Comece aqui</button></p>
      </div>
      <dialog ref={dialog} className="login-dialog" aria-labelledby="login-dialog-title">
        <h2 id="login-dialog-title">{ajuda[assunto][0]}</h2>
        <p>{ajuda[assunto][1]}</p>
        {suporte && <a className="link" href={'mailto:' + suporte}>{suporte}</a>}
        <form method="dialog"><button className="btn secondary">Fechar</button></form>
      </dialog>
    </section>
  );
}

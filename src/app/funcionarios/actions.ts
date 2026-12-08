'use server';

import { redirect } from 'next/navigation';
import { cadastrarFuncionario, exigirConta, removerFuncionario } from '@/lib/sessao-operador';

export async function adicionarFuncionario(form: FormData) {
  const conta = await exigirConta('admin');
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const nome = String(form.get('nome') ?? '').trim();
  const senha = String(form.get('senha') ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !nome || nome.length > 100 || senha.length < 10 || senha.length > 128) {
    redirect('/funcionarios?aviso=invalido');
  }
  redirect(cadastrarFuncionario(conta.empresa, email, nome, senha) ? '/funcionarios?aviso=cadastrado' : '/funcionarios?aviso=duplicado');
}

export async function retirarFuncionario(form: FormData) {
  const conta = await exigirConta('admin');
  const email = form.get('email');
  if (typeof email !== 'string' || email.length > 254) redirect('/funcionarios?aviso=invalido');
  const removido = removerFuncionario(conta.empresa, email);
  redirect(removido ? '/funcionarios?aviso=retirado' : '/funcionarios?aviso=invalido');
}

'use server';

import { redirect } from 'next/navigation';
import { encerrarSessao, iniciarSessao } from '@/lib/sessao-operador';

export async function entrar(_previous: string, formData: FormData): Promise<string> {
  const email = formData.get('email');
  const senha = formData.get('senha');
  const destino = typeof email === 'string' && typeof senha === 'string' &&
    await iniciarSessao(email.trim().toLowerCase(), senha, formData.get('lembrar') === 'on');

  if (!destino) return 'E-mail ou senha inválidos.';
  redirect(destino);
}

export async function sair() {
  await encerrarSessao();
  redirect('/login');
}

'use server';

import { revalidatePath } from 'next/cache';
import { exigirConta } from '@/lib/sessao-operador';
import { redirect } from 'next/navigation';
import { criarLocacao } from '@/lib/frota';

export async function salvarLocacao(_previous: string, formData: FormData): Promise<string> {
  const conta = await exigirConta('admin');
  function field(name: string) {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
  }

  const cacambaId = field('cacambaId');
  const cliente = field('cliente');
  const enderecoEntrega = field('enderecoEntrega');

  if (!/^[A-Z0-9][A-Z0-9-]{0,31}$/.test(cacambaId)) return 'Selecione uma caçamba disponível.';
  if (!cliente || cliente.length > 120) return 'Informe um cliente com até 120 caracteres.';
  if (!enderecoEntrega || enderecoEntrega.length > 200) return 'Informe um endereço de até 200 caracteres.';

  try {
    if (!criarLocacao(conta.empresa, { cacambaId, cliente, enderecoEntrega })) {
      return 'Esta caçamba não está mais disponível. Abra o formulário novamente e selecione outra.';
    }
  } catch (error) {
    console.error('Falha ao criar locação', error);
    return 'Não foi possível criar a locação. Tente novamente.';
  }

  revalidatePath('/dashboard');
  revalidatePath('/cacambas');
  revalidatePath('/cacambas/' + cacambaId);
  revalidatePath('/mapa');
  revalidatePath('/locacoes/nova');
  redirect('/cacambas/' + cacambaId);
}

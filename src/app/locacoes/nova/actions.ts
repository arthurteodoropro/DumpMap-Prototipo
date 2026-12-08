'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { criarLocacao } from '@/lib/frota';

export async function salvarLocacao(_previous: string, formData: FormData): Promise<string> {
  function field(name: string) {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
  }

  const cacambaId = field('cacambaId');
  const cliente = field('cliente');
  const enderecoEntrega = field('enderecoEntrega');
  const retiradaPrevista = field('retiradaPrevista');

  if (!/^[A-Z0-9][A-Z0-9-]{0,31}$/.test(cacambaId)) return 'Selecione uma caçamba disponível.';
  if (!cliente || cliente.length > 120) return 'Informe um cliente com até 120 caracteres.';
  if (!enderecoEntrega || enderecoEntrega.length > 200) return 'Informe um endereço de até 200 caracteres.';

  const data = new Date(retiradaPrevista + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(retiradaPrevista) || retiradaPrevista.startsWith('0000-') ||
      Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== retiradaPrevista) {
    return 'Informe uma data de retirada válida.';
  }

  try {
    if (!criarLocacao({ cacambaId, cliente, enderecoEntrega, retiradaPrevista })) {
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

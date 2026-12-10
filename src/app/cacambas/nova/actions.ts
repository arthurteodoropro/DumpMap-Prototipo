'use server';

import { revalidatePath } from 'next/cache';
import { exigirConta } from '@/lib/sessao-operador';
import { redirect } from 'next/navigation';
import { coordenadas } from '@/lib/coordenadas';
import { cadastrarCacamba } from '@/lib/frota';

export async function salvarCacamba(_previous: string, formData: FormData): Promise<string> {
  const conta = await exigirConta('admin');
  const codigo = formData.get('codigo');
  const id = typeof codigo === 'string' ? codigo.trim().toUpperCase() : '';
  const local = formData.get('endereco');
  const enderecoInformado = typeof local === 'string' ? local.trim() : '';

  if (!/^[A-Z0-9][A-Z0-9-]{0,31}$/.test(id)) {
    return 'Informe um código de até 32 caracteres com letras, números ou hífens.';
  }
  const gps = coordenadas(formData);
  if (!gps) return 'A localização é inválida. Tente obtê-la novamente.';
  const { lat, lng } = gps;
  const ponto = lat !== null && lng !== null ? `Localização GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})` : '';
  const endereco = enderecoInformado || ponto;
  if (!endereco || endereco.length > 200) {
    return 'Informe o endereço atual em até 200 caracteres ou use sua localização.';
  }

  try {
    if (!cadastrarCacamba(conta.empresa, id, endereco, lat, lng)) {
      return 'Já existe uma caçamba com esse código.';
    }
  } catch (error) {
    console.error('Falha ao cadastrar caçamba', error);
    return 'O cadastro falhou. Tente novamente.';
  }

  revalidatePath('/cacambas');
  revalidatePath('/dashboard');
  revalidatePath('/mapa');
  revalidatePath('/locacoes/nova');
  revalidatePath('/movimentacoes');
  redirect('/cacambas/' + id);
}

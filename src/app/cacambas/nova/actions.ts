'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cadastrarCacamba } from '@/lib/frota';

export async function salvarCacamba(_previous: string, formData: FormData): Promise<string> {
  function field(name: string) {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
  }

  const id = field('codigo').toUpperCase();
  const volume = Number(field('volume'));
  const status = field('status');
  const endereco = field('endereco');
  const bairro = field('bairro');
  const latitude = field('latitude');
  const longitude = field('longitude');
  const lat = latitude ? Number(latitude) : null;
  const lng = longitude ? Number(longitude) : null;

  if (!/^[A-Z0-9][A-Z0-9-]{0,31}$/.test(id)) {
    return 'Informe um código de até 32 caracteres com letras, números ou hífens.';
  }
  if (!Number.isFinite(volume) || volume <= 0) return 'Informe uma capacidade maior que zero.';
  if (status !== 'Disponível' && status !== 'Manutenção') return 'Selecione um status válido.';
  if (!endereco || endereco.length > 200 || bairro.length > 100) {
    return 'Informe um endereço de até 200 caracteres e um bairro de até 100 caracteres.';
  }
  if ((lat === null) !== (lng === null) ||
      (lat !== null && (!Number.isFinite(lat) || Math.abs(lat) > 90)) ||
      (lng !== null && (!Number.isFinite(lng) || Math.abs(lng) > 180))) {
    return 'Informe latitude e longitude válidas ou deixe os dois campos em branco.';
  }

  try {
    if (!cadastrarCacamba({ id, volume, status, endereco, bairro, lat, lng })) {
      return 'Já existe uma caçamba com esse código.';
    }
  } catch (error) {
    console.error('Falha ao cadastrar caçamba', error);
    return 'O cadastro falhou. Tente novamente.';
  }

  revalidatePath('/cacambas');
  revalidatePath('/dashboard');
  revalidatePath('/mapa');
  redirect('/cacambas/' + id);
}

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { alterarCodigoCacamba, arquivarCacamba } from '@/lib/frota';
import { exigirConta } from '@/lib/sessao-operador';

const codigoValido = /^[A-Z0-9][A-Z0-9-]{0,31}$/;

function atualizarFrota(codigo: string) {
  revalidatePath('/cacambas/' + codigo);
  revalidatePath('/cacambas');
  revalidatePath('/dashboard');
  revalidatePath('/mapa');
  revalidatePath('/locacoes/nova');
  revalidatePath('/movimentacoes');
}

export async function editarCodigo(codigo: string, _erroAnterior: string, form: FormData): Promise<string> {
  const conta = await exigirConta('admin');
  const entrada = form.get('codigo');
  const novoCodigo = typeof entrada === 'string' ? entrada.trim().toUpperCase() : '';
  if (typeof codigo !== 'string' || !codigoValido.test(codigo) || !codigoValido.test(novoCodigo)) {
    return 'Informe um código de até 32 caracteres com letras, números ou hífens.';
  }

  const resultado = alterarCodigoCacamba(conta.empresa, codigo, novoCodigo);
  if (resultado === 'inexistente') return 'Esta caçamba saiu da frota ou teve o código alterado. Consulte a listagem.';
  if (resultado === 'duplicado') return 'Este código já foi usado por outra caçamba da empresa.';

  atualizarFrota(codigo);
  revalidatePath('/cacambas/' + novoCodigo);
  redirect('/cacambas/' + novoCodigo + '?aviso=editado');
}

export async function excluirCacamba(codigo: string, _erroAnterior: string, _form: FormData): Promise<string> {
  const conta = await exigirConta('admin');
  if (typeof codigo !== 'string' || !codigoValido.test(codigo)) return 'Código inválido.';
  if (!arquivarCacamba(conta.empresa, codigo)) {
    return 'A caçamba já saiu da frota ou possui uma locação ou movimentação em andamento.';
  }

  atualizarFrota(codigo);
  redirect('/cacambas?aviso=retirada');
}

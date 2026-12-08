'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { registrarChegada, registrarEmCampo, registrarSaida } from '@/lib/frota';
import { ehStatusCacamba, type PontoMapa } from '@/lib/data';
import { exigirConta } from '@/lib/sessao-operador';

function atualizarFrota(codigo: string) {
  revalidatePath('/movimentacoes');
  revalidatePath('/cacambas');
  revalidatePath('/cacambas/' + codigo);
  revalidatePath('/dashboard');
  revalidatePath('/mapa');
  revalidatePath('/locacoes/nova');
}

function coordenadas(form: FormData, campoLat = 'lat', campoLng = 'lng') {
  const latitude = String(form.get(campoLat) ?? '').trim();
  const longitude = String(form.get(campoLng) ?? '').trim();
  if (!latitude && !longitude) return { lat: null, lng: null };
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (latitude && longitude && Number.isFinite(lat) && Math.abs(lat) <= 90 &&
      Number.isFinite(lng) && Math.abs(lng) <= 180) return { lat, lng };
}

function codigoValido(codigo: string) {
  return typeof codigo === 'string' && /^[A-Z0-9][A-Z0-9-]{0,31}$/.test(codigo);
}

export async function salvarSaida(codigo: string, origem: string, _previous: string, form: FormData) {
  const operador = await exigirConta();
  if (!codigoValido(codigo) || typeof origem !== 'string' || origem.length > 400) return 'Consulte a caçamba novamente.';
  const campoDestino = form.get('destino');
  const endereco = typeof campoDestino === 'string' ? campoDestino.trim() : '';
  const gps = coordenadas(form, 'destinoLat', 'destinoLng');
  if (!gps) return 'Selecione um ponto válido no mapa.';
  const ponto: PontoMapa | undefined = gps.lat !== null && gps.lng !== null ? [gps.lat, gps.lng] : undefined;
  if (endereco.length > 200) return 'Informe um endereço de destino de até 200 caracteres.';
  const destino = endereco || (ponto && `Ponto no mapa (${ponto.map(valor => valor.toFixed(5)).join(', ')})`);
  if (!destino) return 'Informe o endereço ou marque um ponto no mapa.';
  const sede = form.get('sede') === 'on';
  if (!registrarSaida(operador.empresa, codigo, operador, origem, destino, sede, ponto)) {
    return 'A localização ou a movimentação da caçamba mudou. Consulte o código novamente.';
  }
  atualizarFrota(codigo);
  redirect('/movimentacoes?codigo=' + codigo + '&aviso=saida');
}

export async function salvarChegada(codigo: string, id: number, _previous: string, form: FormData) {
  const operador = await exigirConta();
  if (!codigoValido(codigo) || !Number.isSafeInteger(id) || id < 1) return 'Consulte a movimentação novamente.';
  const status = operador.perfil === 'admin' ? (form.get('status') ?? 'Locada') : 'Locada';
  if (!ehStatusCacamba(status) || status === 'Em transporte') return 'Selecione o status na chegada.';
  const gps = coordenadas(form);
  if (!gps) return 'Informe coordenadas válidas.';
  if (!registrarChegada(operador.empresa, codigo, id, operador, status, gps.lat, gps.lng)) {
    return 'Esta movimentação já mudou. Consulte a caçamba novamente.';
  }
  atualizarFrota(codigo);
  redirect('/movimentacoes?codigo=' + codigo + '&aviso=chegada');
}

export async function salvarRegistroCampo(codigo: string, _previous: string, form: FormData) {
  const operador = await exigirConta('admin');
  const data = form.get('data');
  const hora = form.get('hora');
  const local = String(form.get('local') ?? '').trim();
  const status = form.get('status');
  const gps = coordenadas(form);

  if (!codigoValido(codigo)) return 'Código inválido.';
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data) || data.startsWith('0000-') ||
      typeof hora !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) return 'Informe uma data e hora válidas.';
  const calendario = new Date(data + 'T00:00:00Z');
  if (!Number.isFinite(calendario.valueOf()) || calendario.toISOString().slice(0, 10) !== data) {
    return 'Informe uma data válida.';
  }
  const horario = new Date(data + 'T' + hora + ':00-03:00');
  if (horario.valueOf() > Date.now()) return 'Informe um horário que já ocorreu.';
  if (!local || local.length > 200) return 'Informe um local de até 200 caracteres.';
  if (!ehStatusCacamba(status)) return 'Selecione o status da caçamba.';
  if (!gps) return 'Informe coordenadas válidas.';

  if (!registrarEmCampo(operador.empresa, { codigo, operador, horario: horario.toISOString(), local, status, ...gps })) {
    return 'Esta caçamba não está disponível para registro. Consulte o código novamente.';
  }
  atualizarFrota(codigo);
  redirect('/movimentacoes?codigo=' + codigo + '&aviso=registrado');
}

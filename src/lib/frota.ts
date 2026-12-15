import { banco } from './supabase';
import type { Cacamba, PontoMapa, Status } from './data';
import type { Movimentacao } from './movimentacoes';

type Deslocamento = {
  id: number; origem: string; destino: string; sede: boolean;
  destinoLat: number | null; destinoLng: number | null;
};
type Consulta = Cacamba & { viagem: Deslocamento | null };
type RegistroCampo = {
  codigo: string; horario: string; local: string;
  lat: number | null; lng: number | null; status: Status;
};
type Historico = RegistroCampo & {
  id: number; responsavel: string; carga: 'Carregado' | 'Descarregado' | null;
  evento: 'Saída' | 'Chegada' | null; origem: string | null; destino: string | null;
};

async function consultar(cod: string, numero: boolean) {
  const { data } = await (await banco()).rpc('consultar', { cod, numero }).throwOnError();
  return data as Consulta[];
}

export async function buscarCacamba(id: string) {
  return (await consultar(id, false))[0];
}

export async function buscarCacambaPeloNumero(numero: string) {
  const itens = await consultar(numero, true);
  return { cacamba: itens.length === 1 ? itens[0] : undefined, ambigua: itens.length > 1 };
}

// Paginar também quando o limite de linhas do PostgREST for menor que a frota.
async function frota(disponiveis: boolean) {
  const db = await banco();
  const itens: Cacamba[] = [];
  for (;;) {
    let query = db.from('frota').select('id,status,cliente,endereco,bairro,lat,lng,enderecoEntrega,atualizadaEm', { count: 'exact' });
    if (disponiveis) query = query.eq('disponivel', true);
    const { data, count } = await query.order('id').range(itens.length, itens.length + 499).throwOnError();
    itens.push(...data as Cacamba[]);
    if (!data.length || itens.length >= (count ?? 0)) return itens;
  }
}

export const listarCacambas = () => frota(false);
export const listarCacambasDisponiveis = async () => (await frota(true)).map(({ id }) => ({ id }));

export async function listarRegistrosCampo(codigo?: string) {
  let query = (await banco()).from('registros')
    .select('id,codigo,responsavel,horario,local,status,carga,lat,lng,origem,destino,evento');
  if (codigo) query = query.eq('codigo', codigo);
  const { data } = await query.order('horario', { ascending: false }).order('id', { ascending: false })
    .limit(20).throwOnError();
  return data as Historico[];
}

export async function listarMovimentacoes(codigo?: string) {
  let query = (await banco()).from('movimentacoes')
    .select('locacaoId,etapa,responsavel,registradaEm,locacoes!inner(codigo)')
    .order('registradaEm', { ascending: false }).order('locacaoId', { ascending: false }).order('etapa', { ascending: false });
  query = codigo ? query.eq('locacoes.codigo', codigo) : query.limit(5);
  const { data } = await query.returns<(Movimentacao & { locacoes: { codigo: string } })[]>().throwOnError();
  return data.map(({ locacoes, ...item }) => ({ ...item, codigo: locacoes.codigo }));
}

async function operar(acao: string, cod: string, dados: object = {}) {
  const { data } = await (await banco()).rpc('operar', { acao, cod, dados }).throwOnError();
  return data as string;
}

export async function cadastrarCacamba(codigo: string, local: string, lat: number | null, lng: number | null) {
  return await operar('cadastrar', codigo, { local, lat, lng }) === 'ok';
}

export async function criarLocacao(locacao: { cacambaId: string; cliente: string; enderecoEntrega: string }) {
  return await operar('locar', locacao.cacambaId, locacao) === 'ok';
}

export function alterarCodigoCacamba(codigo: string, novo: string) {
  return operar('alterar', codigo, { novo });
}

export async function arquivarCacamba(codigo: string) {
  return await operar('arquivar', codigo) === 'ok';
}

export async function registrarEmCampo({ codigo, ...dados }: RegistroCampo) {
  return await operar('campo', codigo, dados) === 'ok';
}

export async function registrarSaida(codigo: string, origem: string, destino: string, sede: boolean, ponto?: PontoMapa) {
  return await operar('saida', codigo, { origem, destino, sede, lat: ponto?.[0], lng: ponto?.[1] }) === 'ok';
}

export async function registrarChegada(codigo: string, id: number, status: Exclude<Status, 'Em transporte'>,
  lat: number | null, lng: number | null) {
  return await operar('chegada', codigo, { id, status, lat, lng }) === 'ok';
}

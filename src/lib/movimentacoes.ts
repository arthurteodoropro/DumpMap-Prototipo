import type { Status } from './data';

export const etapas = [
  { titulo: 'Saída para entrega', acao: 'Registrar saída para entrega', status: 'Em transporte' },
  { titulo: 'Entrega no local da locação', acao: 'Confirmar entrega', status: 'Locada' },
  { titulo: 'Saída para retorno à sede', acao: 'Registrar saída para retorno', status: 'Em transporte' },
  { titulo: 'Chegada à sede', acao: 'Confirmar chegada', status: 'Disponível' },
] satisfies { titulo: string; acao: string; status: Status }[];

export type Movimentacao = {
  locacaoId: number;
  etapa: number;
  responsavel: string;
  registradaEm: string;
};

export function formatarHorario(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

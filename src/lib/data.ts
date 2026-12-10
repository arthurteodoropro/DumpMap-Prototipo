export const statusCacamba = ['Disponível', 'Em transporte', 'Locada', 'Manutenção'] as const;
export type Status = typeof statusCacamba[number];

export function ehStatusCacamba(valor: unknown): valor is Status {
  return statusCacamba.some(status => status === valor);
}
export type PontoMapa = [latitude: number, longitude: number];
export type Cacamba={id:string;status:Status;cliente:string;endereco:string;bairro:string;lat:number|null;lng:number|null;enderecoEntrega?:string|null;atualizadaEm?:string|null};
export function localizacaoCacamba(cacamba: Pick<Cacamba, 'endereco' | 'bairro'>) {
  return [cacamba.endereco, cacamba.bairro].filter(Boolean).join(' · ');
}

export const resumo=[{label:'Total de caçambas',value:48,detail:'Frota cadastrada'},{label:'Locadas',value:28,detail:'58% da frota em operação'},{label:'Disponíveis',value:12,detail:'Prontas para nova locação'},{label:'Em transporte',value:5,detail:'Em deslocamento'},{label:'Em manutenção',value:3,detail:'Indisponíveis para locação'}];

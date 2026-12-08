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

export const cacambas:Cacamba[]=[
{id:'CAC-001',status:'Locada',cliente:'Construtora Horizonte',endereco:'Rua Augusta, 1250',bairro:'Consolação',lat:-23.5565,lng:-46.6572},
{id:'CAC-002',status:'Disponível',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',lat:-23.5285,lng:-46.7363},
{id:'CAC-003',status:'Locada',cliente:'Obras Vila Mariana',endereco:'Rua Domingos de Morais, 650',bairro:'Vila Mariana',lat:-23.5863,lng:-46.6364},
{id:'CAC-004',status:'Em transporte',cliente:'Construtora Atlas',endereco:'Av. Rebouças, 820',bairro:'Pinheiros',lat:-23.5662,lng:-46.6754},
{id:'CAC-005',status:'Em transporte',cliente:'Reforma Pinheiros',endereco:'Rua dos Pinheiros, 320',bairro:'Pinheiros',lat:-23.5619,lng:-46.6825},
{id:'CAC-006',status:'Manutenção',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',lat:-23.5285,lng:-46.7363},
{id:'CAC-007',status:'Locada',cliente:'Engenharia Paulista',endereco:'Alameda Santos, 980',bairro:'Jardim Paulista',lat:-23.5687,lng:-46.6529},
{id:'CAC-008',status:'Disponível',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',lat:-23.5285,lng:-46.7363}
];
export const resumo=[{label:'Total de caçambas',value:48,detail:'Frota cadastrada'},{label:'Locadas',value:28,detail:'58% da frota em operação'},{label:'Disponíveis',value:12,detail:'Prontas para nova locação'},{label:'Em transporte',value:5,detail:'Em deslocamento'},{label:'Em manutenção',value:3,detail:'Indisponíveis para locação'}];

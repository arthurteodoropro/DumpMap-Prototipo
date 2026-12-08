export type Status='Locada'|'Disponível'|'Em transporte'|'Manutenção';
export type Cacamba={id:string;volume:number;status:Status;cliente:string;endereco:string;bairro:string;retirada:string;lat:number|null;lng:number|null;contrato?:string|null;enderecoEntrega?:string|null};
export const cacambas:Cacamba[]=[
{id:'CAC-001',volume:5,status:'Locada',cliente:'Construtora Horizonte',endereco:'Rua Augusta, 1250',bairro:'Consolação',retirada:'Hoje, 16:00',lat:-23.5565,lng:-46.6572,contrato:'LOC-2026-0184'},
{id:'CAC-002',volume:5,status:'Disponível',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',retirada:'—',lat:-23.5285,lng:-46.7363},
{id:'CAC-003',volume:4,status:'Locada',cliente:'Obras Vila Mariana',endereco:'Rua Domingos de Morais, 650',bairro:'Vila Mariana',retirada:'Hoje, 10:00 · atrasada',lat:-23.5863,lng:-46.6364},
{id:'CAC-004',volume:5,status:'Em transporte',cliente:'Construtora Atlas',endereco:'Av. Rebouças, 820',bairro:'Pinheiros',retirada:'05 dez, 14:00',lat:-23.5662,lng:-46.6754},
{id:'CAC-005',volume:3,status:'Em transporte',cliente:'Reforma Pinheiros',endereco:'Rua dos Pinheiros, 320',bairro:'Pinheiros',retirada:'07 dez, 11:00',lat:-23.5619,lng:-46.6825},
{id:'CAC-006',volume:5,status:'Manutenção',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',retirada:'—',lat:-23.5285,lng:-46.7363},
{id:'CAC-007',volume:4,status:'Locada',cliente:'Engenharia Paulista',endereco:'Alameda Santos, 980',bairro:'Jardim Paulista',retirada:'Hoje, 15:00',lat:-23.5687,lng:-46.6529},
{id:'CAC-008',volume:5,status:'Disponível',cliente:'',endereco:'Pátio central',bairro:'Vila Leopoldina',retirada:'—',lat:-23.5285,lng:-46.7363}
];
export const resumo=[{label:'Total de caçambas',value:48,detail:'Frota cadastrada'},{label:'Locadas',value:28,detail:'58% da frota em operação'},{label:'Disponíveis',value:12,detail:'Prontas para nova locação'},{label:'Em transporte',value:5,detail:'Em entrega ou retirada'},{label:'Em manutenção',value:3,detail:'Indisponíveis para locação'}];

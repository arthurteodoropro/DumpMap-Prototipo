import type {Status} from '@/lib/data';
export default function StatusPill({status}:{status:Status}){return <span className={'pill '+(status==='Disponível'?'disponivel':status==='Em transporte'?'transporte':status==='Manutenção'?'manutencao':'')}>{status}</span>}

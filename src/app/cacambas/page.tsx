import Link from 'next/link';import AppLayout from '@/components/layout';import CacambasTable from '@/components/cacambas-table';
import { listarCacambas } from "@/lib/frota";
export const dynamic = "force-dynamic";
export default function Cacambas(){return <AppLayout><div className="heading"><div><h1>Caçambas</h1><p>Acompanhe a disponibilidade e o status da sua frota.</p></div><Link className="btn" href="/cacambas/nova">＋ Cadastrar caçamba</Link></div><CacambasTable cacambas={listarCacambas()}/></AppLayout>}

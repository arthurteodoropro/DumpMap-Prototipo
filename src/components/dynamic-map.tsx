'use client';import dynamic from 'next/dynamic';
import type { Cacamba } from '@/lib/data';
const MapView=dynamic(()=>import('./map-view'),{ssr:false,loading:()=> <div className="card map-area">Carregando mapa...</div>});
export default function DynamicMap({cacambas}:{cacambas:Cacamba[]}){return <MapView cacambas={cacambas}/>}

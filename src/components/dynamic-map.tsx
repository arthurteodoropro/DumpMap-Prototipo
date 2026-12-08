'use client';import dynamic from 'next/dynamic';
const MapView=dynamic(()=>import('./map-view'),{ssr:false,loading:()=> <div className="card map-area">Carregando mapa...</div>});
export default function DynamicMap(){return <MapView/>}

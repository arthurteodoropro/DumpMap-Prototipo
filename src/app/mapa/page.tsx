import AppLayout from '@/components/layout';import DynamicMap from '@/components/dynamic-map';
export default function Mapa(){return <AppLayout><div className="heading"><div><h1>Mapa de localização</h1><p>Saiba onde cada caçamba está e o que precisa de atenção.</p></div></div><DynamicMap/></AppLayout>}

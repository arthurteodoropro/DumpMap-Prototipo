import AtualizacaoFrota from '@/components/atualizacao-frota';
import DynamicMap from '@/components/dynamic-map';
import AppLayout from '@/components/layout';
import { listarCacambas } from '@/lib/frota';
import { exigirConta } from '@/lib/sessao-operador';

export default async function Mapa() {
  const conta = await exigirConta('admin');
  const cacambas = listarCacambas(conta.empresa);

  return (
    <AppLayout empresaNome={conta.empresaNome}>
      <AtualizacaoFrota />
      <div className="heading">
        <div><h1>Mapa de localização</h1><p>Veja a última posição registrada de cada caçamba.</p></div>
      </div>
      <DynamicMap cacambas={cacambas} />
    </AppLayout>
  );
}

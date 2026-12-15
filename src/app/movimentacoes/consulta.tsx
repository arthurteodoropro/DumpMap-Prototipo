'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import LeitorCodigo from '@/components/leitor-codigo';

export default function Consulta({ codigo }: { codigo: string }) {
  const router = useRouter();
  const [numeroParaConfirmar, setNumeroParaConfirmar] = useState('');

  const consultarLeitura = useCallback((numero: string, confiavel: boolean) => {
    if (confiavel) {
      setNumeroParaConfirmar('');
      router.push('/movimentacoes?numero=' + encodeURIComponent(numero));
    } else {
      setNumeroParaConfirmar(numero);
    }
  }, [router]);

  function confirmarNumero() {
    router.push('/movimentacoes?numero=' + encodeURIComponent(numeroParaConfirmar));
    setNumeroParaConfirmar('');
  }

  return (
    <form className="card field-lookup" action="/movimentacoes" method="get" style={{ marginBottom: 18 }}>
      <label className="field">Código da caçamba
        <input name="codigo" placeholder="CAC-009" defaultValue={codigo} autoCapitalize="characters"
          autoComplete="off" required maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9\-]{0,31}" />
      </label>
      <div className="field-tools">
        <button className="btn">Consultar</button>
      </div>
      <LeitorCodigo apenasNumeros aoLer={consultarLeitura} />
      {numeroParaConfirmar && (
        <div className="field-tools">
          <p role="status">Confira o número lido antes de consultar.</p>
          <button className="btn secondary" type="button" onClick={confirmarNumero}>
            Consultar número {numeroParaConfirmar}
          </button>
        </div>
      )}
    </form>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorConstructor = new (options: { formats: string[] }) => Detector;

export default function Consulta({ codigo }: { codigo: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (!aberto || !video.current) return;
    const elemento = video.current;
    const BarcodeDetector = (window as Window & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
    if (!BarcodeDetector || !navigator.mediaDevices?.getUserMedia) return;

    let encerrado = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;

    async function iniciar(Detector: DetectorConstructor) {
      const detector = new Detector({ formats: ['qr_code', 'code_128', 'code_39'] });
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (encerrado) {
        camera.getTracks().forEach(track => track.stop());
        return;
      }
      stream = camera;
      elemento.srcObject = camera;
      await elemento.play();

      async function ler() {
        if (encerrado) return;
        try {
          const leituras = await detector.detect(elemento);
          if (encerrado) return;
          const codigoLido = leituras.map(item => item.rawValue.trim().toUpperCase())
            .find(valor => /^[A-Z0-9][A-Z0-9-]{0,31}$/.test(valor));
          if (codigoLido) {
            setAberto(false);
            router.push('/movimentacoes?codigo=' + encodeURIComponent(codigoLido));
            return;
          }
          if (leituras.length) setAviso('A etiqueta deve conter apenas o código da caçamba.');
          timer = window.setTimeout(ler, 250);
        } catch {
          if (!encerrado) {
            setAviso('Falha na leitura. Digite o código da etiqueta.');
            setAberto(false);
          }
        }
      }
      void ler();
    }

    void iniciar(BarcodeDetector).catch(() => {
      if (!encerrado) {
        setAviso('Não foi possível abrir a câmera. Confira a permissão ou digite o código.');
        setAberto(false);
      }
    });
    return () => {
      encerrado = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      elemento.srcObject = null;
    };
  }, [aberto, router]);

  function abrirCamera() {
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
      setAviso('Leitura pela câmera indisponível neste navegador. Digite o código da etiqueta.');
      return;
    }
    setAviso('');
    setAberto(true);
  }

  return (
    <form className="card" action="/movimentacoes" method="get" style={{ marginBottom: 18 }}>
      <label className="field">Código da caçamba
        <input name="codigo" placeholder="CAC-009" defaultValue={codigo} autoCapitalize="characters"
          autoComplete="off" required maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9\-]{0,31}" />
      </label>
      <div className="field-tools">
        <button className="btn">Consultar</button>
        <button type="button" className="btn secondary" onClick={aberto ? () => setAberto(false) : abrirCamera}>
          {aberto ? 'Fechar câmera' : 'Escanear etiqueta'}
        </button>
        {aberto && <video ref={video} autoPlay muted playsInline aria-label="Aponte a câmera para a etiqueta da caçamba" />}
      </div>
      {aviso && <p className="field-notice" role="status">{aviso}</p>}
    </form>
  );
}

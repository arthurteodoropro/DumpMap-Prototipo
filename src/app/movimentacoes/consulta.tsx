'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Worker } from 'tesseract.js';

export default function Consulta({ codigo }: { codigo: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const guia = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState('');
  const [numeroParaConfirmar, setNumeroParaConfirmar] = useState('');

  useEffect(() => {
    const elemento = video.current;
    const moldura = guia.current;
    if (!aberto || !elemento || !moldura) return;
    const cameraVideo = elemento;
    const guiaNumero = moldura;

    const quadro = document.createElement('canvas');
    const contexto = quadro.getContext('2d');
    let encerrado = false;
    let stream: MediaStream | undefined;
    let leitor: Worker | undefined;
    let timerLeitura: number | undefined;
    let timerOCR: number | undefined;
    let leituraAnterior = '';
    let confiancaAnterior = 0;

    function encerrar() {
      encerrado = true;
      window.clearTimeout(timerLeitura);
      window.clearTimeout(timerOCR);
      stream?.getTracks().forEach(track => track.stop());
      cameraVideo.srcObject = null;
      if (leitor) {
        void leitor.terminate();
        leitor = undefined;
      }
    }

    function falhar(mensagem: string) {
      if (encerrado) return;
      encerrar();
      setAviso(mensagem);
      setAberto(false);
    }

    const erroOCR = 'Não foi possível ler o número pela câmera. Tente novamente ou digite o código.';

    async function ler(ocr: Worker, imagem: CanvasRenderingContext2D) {
      if (encerrado) return;

      try {
        const { videoWidth, videoHeight, clientWidth, clientHeight } = cameraVideo;
        if (videoWidth && videoHeight && clientWidth && clientHeight && cameraVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          // A prévia usa object-fit: cover. Converte a área visível da guia em pixels da câmera.
          const escala = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
          const largura = guiaNumero.offsetWidth / escala;
          const altura = guiaNumero.offsetHeight / escala;
          quadro.width = Math.round(largura);
          quadro.height = Math.round(altura);
          imagem.drawImage(cameraVideo, (videoWidth - largura) / 2, (videoHeight - altura) / 2,
            largura, altura, 0, 0, quadro.width, quadro.height);

          timerOCR = window.setTimeout(() => falhar(erroOCR), 20_000);
          const { data } = await ocr.recognize(quadro);
          window.clearTimeout(timerOCR);
          if (encerrado) return;

          const texto = data.text.trim();
          const numero = /^\d{1,32}$/.test(texto) ? texto : '';
          if (numero && numero === leituraAnterior) {
            encerrar();
            setAberto(false);
            if (Math.min(data.confidence, confiancaAnterior) >= 70) {
              setAviso('Número lido: ' + numero + '.');
              router.push('/movimentacoes?numero=' + encodeURIComponent(numero));
            } else {
              setAviso('Confira o número lido antes de consultar.');
              setNumeroParaConfirmar(numero);
            }
            return;
          }
          leituraAnterior = numero;
          confiancaAnterior = data.confidence;
        }
        timerLeitura = window.setTimeout(() => void ler(ocr, imagem), 400);
      } catch {
        falhar(erroOCR);
      }
    }

    async function iniciar(imagem: CanvasRenderingContext2D) {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (encerrado) {
          camera.getTracks().forEach(track => track.stop());
          return;
        }

        stream = camera;
        cameraVideo.srcObject = camera;
        await cameraVideo.play();
      } catch {
        falhar('Não foi possível abrir a câmera. Confira a permissão ou digite o código.');
        return;
      }

      if (encerrado) return;
      setAviso('Preparando a leitura. Enquadre apenas os números da caçamba.');
      timerOCR = window.setTimeout(() => falhar(erroOCR), 45_000);
      try {
        const { createWorker, OEM, PSM } = await import('tesseract.js');
        if (encerrado) return;
        const worker = await createWorker('eng', OEM.LSTM_ONLY, { errorHandler: () => falhar(erroOCR) }, {
          load_system_dawg: '0',
          load_freq_dawg: '0',
        });
        if (encerrado) {
          void worker.terminate();
          return;
        }

        leitor = worker;
        await worker.setParameters({
          tessedit_char_whitelist: '0123456789',
          tessedit_pageseg_mode: PSM.SINGLE_WORD,
        });
        window.clearTimeout(timerOCR);
        if (encerrado) return;

        setAviso('Aproxime a câmera e mantenha o número inteiro dentro da moldura.');
        void ler(worker, imagem);
      } catch {
        falhar(erroOCR);
      }
    }

    if (contexto) void iniciar(contexto);
    else falhar(erroOCR);
    return encerrar;
  }, [aberto, router]);

  function abrirCamera() {
    setNumeroParaConfirmar('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setAviso('Câmera indisponível. Abra o site por HTTPS ou digite o código.');
      return;
    }
    setAviso('Abrindo a câmera…');
    setAberto(true);
  }

  function fecharCamera() {
    setAberto(false);
    setAviso('');
  }

  function confirmarNumero() {
    router.push('/movimentacoes?numero=' + encodeURIComponent(numeroParaConfirmar));
    setNumeroParaConfirmar('');
    setAviso('');
  }

  return (
    <form className="card" action="/movimentacoes" method="get" style={{ marginBottom: 18 }}>
      <label className="field">Código da caçamba
        <input name="codigo" placeholder="CAC-009" defaultValue={codigo} autoCapitalize="characters"
          autoComplete="off" required maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9\-]{0,31}" />
      </label>
      <div className="field-tools">
        <button className="btn">Consultar</button>
        <button type="button" className="btn secondary" onClick={aberto ? fecharCamera : abrirCamera}>
          {aberto ? 'Fechar câmera' : 'Ler número pela câmera'}
        </button>
        {aberto && (
          <div className="camera-preview">
            <video ref={video} autoPlay muted playsInline aria-label="Prévia da câmera" />
            <div ref={guia} className="camera-guide" aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="camera-notice" role="status">{aviso}</p>
      {numeroParaConfirmar && (
        <div className="field-tools">
          <button className="btn secondary" type="button" onClick={confirmarNumero}>
            Consultar número {numeroParaConfirmar}
          </button>
        </div>
      )}
    </form>
  );
}

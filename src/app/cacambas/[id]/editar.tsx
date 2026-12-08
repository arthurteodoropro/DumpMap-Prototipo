'use client';

import { X } from 'lucide-react';
import { useActionState, useId, useRef, useState } from 'react';
import { editarCodigo, excluirCacamba } from './actions';

export default function EditarCacamba({ codigo, podeExcluir }: { codigo: string; podeExcluir: boolean }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useId();
  const [confirmando, setConfirmando] = useState(false);
  const [erroEdicao, salvar, salvando] = useActionState(editarCodigo.bind(null, codigo), '');
  const [erroExclusao, excluir, excluindo] = useActionState(excluirCacamba.bind(null, codigo), '');
  const pendente = salvando || excluindo;

  return (
    <>
      <button className="btn secondary" type="button" aria-haspopup="dialog" onClick={() => dialogo.current?.showModal()}>
        Editar
      </button>
      <dialog className="card container-edit-dialog" ref={dialogo} aria-labelledby={titulo}
        onClose={() => setConfirmando(false)} onCancel={evento => { if (pendente) evento.preventDefault(); }}>
        <div className="container-edit-title">
          <h2 id={titulo}>Editar caçamba {codigo}</h2>
          <button className="link container-edit-close" type="button" aria-label="Fechar"
            disabled={pendente} onClick={() => dialogo.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="field" action={salvar}>
          <label className="field">Código da caçamba
            <input name="codigo" defaultValue={codigo} maxLength={32} autoCapitalize="characters" required />
          </label>
          {erroEdicao && <p role="alert">{erroEdicao}</p>}
          <button className="btn" disabled={pendente}>{salvando ? 'Salvando…' : 'Salvar código'}</button>
        </form>
        <div className="container-edit-remove">
          {!podeExcluir ? (
            <p>Finalize a locação ou o deslocamento em andamento para excluir esta caçamba da frota.</p>
          ) : confirmando ? (
            <form className="field" action={excluir}>
              <p>Excluir {codigo} da frota? O histórico será preservado.</p>
              <div className="container-actions">
                <button className="btn container-delete" disabled={pendente}>{excluindo ? 'Excluindo…' : 'Confirmar exclusão'}</button>
                <button className="btn secondary" type="button" disabled={pendente} onClick={() => setConfirmando(false)}>Cancelar</button>
              </div>
              {erroExclusao && <p role="alert">{erroExclusao}</p>}
            </form>
          ) : (
            <button className="btn container-delete" type="button" disabled={pendente}
              onClick={() => setConfirmando(true)}>Excluir da frota</button>
          )}
        </div>
      </dialog>
    </>
  );
}

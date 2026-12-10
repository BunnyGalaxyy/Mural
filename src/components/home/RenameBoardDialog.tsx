import { useEffect, useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface RenameBoardDialogProps {
  open: boolean;
  currentTitle: string;
  onClose: () => void;
  onRename: (title: string) => void;
}

export function RenameBoardDialog({ open, currentTitle, onClose, onRename }: RenameBoardDialogProps) {
  const [title, setTitle] = useState(currentTitle);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTitle(currentTitle);
  }, [open, currentTitle]);

  const canSave = title.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    onRename(title.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Renomear quadro"
      onClose={onClose}
      size="sm"
      initialFocus={inputRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!canSave} onClick={submit}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="field">
          <span className="field__label">Nome do quadro</span>
          <input
            ref={inputRef}
            className="input"
            value={title}
            maxLength={80}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
      </form>
    </Modal>
  );
}

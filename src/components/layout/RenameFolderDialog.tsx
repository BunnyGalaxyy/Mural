import { useEffect, useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface RenameFolderDialogProps {
  open: boolean;
  currentName: string;
  onClose: () => void;
  onRename: (name: string) => void;
}

export function RenameFolderDialog({ open, currentName, onClose, onRename }: RenameFolderDialogProps) {
  const [name, setName] = useState(currentName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setName(currentName);
  }, [open, currentName]);

  const canSave = name.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    onRename(name.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Renomear pasta"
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
          <span className="field__label">Nome da pasta</span>
          <input
            ref={inputRef}
            className="input"
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
      </form>
    </Modal>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { WORKSPACE_COLORS } from '../../data/seed';

interface NewWorkspaceDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: { name: string; color: string }) => void;
}

export function NewWorkspaceDialog({ open, onClose, onCreate }: NewWorkspaceDialogProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(WORKSPACE_COLORS[0]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setColor(WORKSPACE_COLORS[0]);
  }, [open]);

  const canCreate = name.trim().length > 0;

  return (
    <Modal
      open={open}
      title="Novo espaço de trabalho"
      description="Separe projetos pessoais e profissionais em espaços independentes."
      onClose={onClose}
      size="sm"
      initialFocus={inputRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            icon="plus"
            disabled={!canCreate}
            onClick={() => {
              if (!canCreate) return;
              onCreate({ name: name.trim(), color });
              onClose();
            }}
          >
            Criar espaço
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canCreate) return;
          onCreate({ name: name.trim(), color });
          onClose();
        }}
      >
        <label className="field">
          <span className="field__label">Nome</span>
          <input
            ref={inputRef}
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Trabalho, Estudos, Pessoal"
            maxLength={40}
            required
          />
        </label>
        <fieldset className="field field--fieldset">
          <legend className="field__label">Cor</legend>
          <div className="swatch-row">
            {WORKSPACE_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={`swatch ${color === option ? 'is-active' : ''}`.trim()}
                style={{ background: option }}
                aria-label={`Cor ${option}`}
                aria-pressed={color === option}
                onClick={() => setColor(option)}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { ResetMode } from '../../state/store';
import { Icon } from '../icons';

interface ResetDataDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (mode: ResetMode) => void;
}

export function ResetDataDialog({ open, onClose, onConfirm }: ResetDataDialogProps) {
  const [mode, setMode] = useState<ResetMode>('demo');

  useEffect(() => {
    if (open) setMode('demo');
  }, [open]);

  return (
    <Modal
      open={open}
      title="Reiniciar dados locais"
      description="Escolha o que deve acontecer com os quadros salvos neste navegador."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            icon="refresh"
            onClick={() => {
              onConfirm(mode);
              onClose();
            }}
          >
            {mode === 'demo' ? 'Restaurar demonstração' : 'Apagar tudo'}
          </Button>
        </>
      }
    >
      <div className="reset-options" role="radiogroup" aria-label="Tipo de reinício">
        <button
          type="button"
          className={`reset-option ${mode === 'demo' ? 'is-active' : ''}`.trim()}
          role="radio"
          aria-checked={mode === 'demo'}
          onClick={() => setMode('demo')}
        >
          <span className="reset-option__icon">
            <Icon name="sparkles" size={19} />
          </span>
          <span className="reset-option__text">
            <strong>Restaurar demonstração</strong>
            <span>Apaga as alterações atuais e recria os quadros de exemplo.</span>
          </span>
          <span className="reset-option__radio" aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`reset-option ${mode === 'empty' ? 'is-active' : ''}`.trim()}
          role="radio"
          aria-checked={mode === 'empty'}
          onClick={() => setMode('empty')}
        >
          <span className="reset-option__icon">
            <Icon name="trash" size={19} />
          </span>
          <span className="reset-option__text">
            <strong>Apagar todos os dados</strong>
            <span>Começa do zero com um espaço de trabalho vazio.</span>
          </span>
          <span className="reset-option__radio" aria-hidden="true" />
        </button>
      </div>
      <p className="reset-warning">
        Esta ação substitui os dados salvos no navegador. Não há como desfazer.
      </p>
    </Modal>
  );
}

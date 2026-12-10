import { useEffect, useRef, useState } from 'react';
import type { ResetMode } from '../../state/store';
import { Icon } from '../icons';
import { Modal } from '../ui/Modal';

interface WelcomeDialogProps {
  open: boolean;
  onChoose: (mode: ResetMode) => Promise<void>;
}

const OPTIONS: Array<{
  mode: ResetMode;
  icon: 'sparkles' | 'board';
  title: string;
  description: string;
  action: string;
}> = [
  {
    mode: 'empty',
    icon: 'sparkles',
    title: 'Começar do zero',
    description: 'Um espaço limpo, só seu, para criar os primeiros quadros no seu ritmo.',
    action: 'Começar vazio',
  },
  {
    mode: 'demo',
    icon: 'board',
    title: 'Explorar uma demonstração',
    description: 'Abra quadros de exemplo com notas, imagens e listas para conhecer o Mural.',
    action: 'Ver demonstração',
  },
];

export function WelcomeDialog({ open, onChoose }: WelcomeDialogProps) {
  const [starting, setStarting] = useState<ResetMode | null>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) setStarting(null);
  }, [open]);

  const choose = async (mode: ResetMode) => {
    if (starting) return;
    setStarting(mode);
    try {
      await onChoose(mode);
    } finally {
      setStarting(null);
    }
  };

  return (
    <Modal
      open={open}
      title="Bem-vindo ao Mural"
      description="Antes de começar, escolha como você quer o seu espaço. Você pode mudar isso depois."
      onClose={() => undefined}
      dismissible={false}
      size="lg"
      initialFocus={firstOptionRef}
      footer={
        <p className="welcome__footnote">
          Sua escolha fica salva apenas neste dispositivo e pode ser alterada em{' '}
          <strong>Reiniciar dados locais</strong>.
        </p>
      }
    >
      <div className="welcome">
        <div className="welcome__options">
          {OPTIONS.map((option, index) => (
            <button
              key={option.mode}
              ref={index === 0 ? firstOptionRef : undefined}
              type="button"
              className="welcome-option"
              disabled={starting !== null}
              onClick={() => void choose(option.mode)}
            >
              <span className={`welcome-option__icon welcome-option__icon--${option.mode}`}>
                <Icon name={option.icon} size={24} />
              </span>
              <span className="welcome-option__text">
                <strong>{option.title}</strong>
                <span>{option.description}</span>
              </span>
              <span className="welcome-option__action">
                {starting === option.mode ? 'Preparando…' : option.action}
                {starting !== option.mode && <Icon name="arrow-right" size={14} />}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

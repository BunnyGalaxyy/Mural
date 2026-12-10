import { useApp } from '../../state/store';
import { Icon } from '../icons';

export function SaveIndicator() {
  const { saveStatus, lastSavedAt, saveError, retrySave } = useApp();

  if (saveStatus === 'error') {
    return (
      <span className="save-status save-status--error" role="status">
        <Icon name="alert" size={13} />
        <span>{saveError ?? 'Falha ao salvar'}</span>
        <button type="button" className="save-status__retry" onClick={retrySave}>
          Tentar novamente
        </button>
      </span>
    );
  }

  const label =
    saveStatus === 'saving' ? 'Salvando…' : saveStatus === 'saved' ? 'Salvo' : 'Carregando…';
  const title =
    saveStatus === 'saved' && lastSavedAt
      ? `Último salvamento às ${new Date(lastSavedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
      : undefined;

  return (
    <span className={`save-status save-status--${saveStatus}`.trim()} role="status" title={title}>
      <span className="save-status__dot" aria-hidden="true" />
      {label}
    </span>
  );
}

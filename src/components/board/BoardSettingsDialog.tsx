import { useEffect, useMemo, useRef, useState } from 'react';
import type { Board, Folder, Workspace } from '../../types';
import { ACCENTS } from '../../data/palette';
import { resolveImageSrc } from '../../data/imageStore';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Icon } from '../icons';

export interface BoardSettingsPatch {
  title: string;
  description: string;
  workspaceId: string;
  folderId: string | null;
  accent: string;
}

interface BoardSettingsDialogProps {
  open: boolean;
  board: Board;
  workspaces: Workspace[];
  folders: Folder[];
  onClose: () => void;
  onSave: (patch: BoardSettingsPatch) => void;
  onUploadCover: () => void;
  onRemoveCover: () => void;
  onRequestDelete: () => void;
}

export function BoardSettingsDialog({
  open,
  board,
  workspaces,
  folders,
  onClose,
  onSave,
  onUploadCover,
  onRemoveCover,
  onRequestDelete,
}: BoardSettingsDialogProps) {
  const [title, setTitle] = useState(board.title);
  const [description, setDescription] = useState(board.description);
  const [workspaceId, setWorkspaceId] = useState(board.workspaceId);
  const [folderId, setFolderId] = useState<string | null>(board.folderId);
  const [accent, setAccent] = useState(board.accent);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(board.title);
    setDescription(board.description);
    setWorkspaceId(board.workspaceId);
    setFolderId(board.folderId);
    setAccent(board.accent);
  }, [open, board]);

  const workspaceFolders = useMemo(
    () => folders.filter((folder) => folder.workspaceId === workspaceId),
    [folders, workspaceId],
  );

  const canSave = title.trim().length > 0;
  const cover = resolveImageSrc(board.cover);

  const save = () => {
    if (!canSave) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      workspaceId,
      folderId,
      accent,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Configurações do quadro"
      description="Ajuste o nome e a organização do quadro."
      onClose={onClose}
      size="lg"
      initialFocus={titleRef}
      footer={
        <>
          <Button variant="danger" icon="trash" className="modal__footer-start" onClick={onRequestDelete}>
            Excluir quadro
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!canSave} onClick={save}>
            Salvar alterações
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span className="field__label">Nome do quadro</span>
          <input
            ref={titleRef}
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            required
          />
        </label>

        <label className="field">
          <span className="field__label">Descrição</span>
          <textarea
            className="textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            maxLength={240}
            placeholder="Um resumo deste quadro."
          />
        </label>

        <div className="field">
          <span className="field__label">Capa do quadro</span>
          <div className="cover-picker">
            <span className={`cover-picker__preview ${cover ? 'has-cover' : ''}`.trim()}>
              {cover ? (
                <img src={cover} alt={`Capa do quadro ${board.title}`} />
              ) : (
                <Icon name="image" size={22} />
              )}
            </span>
            <div className="cover-picker__body">
              <div className="cover-picker__actions">
                <Button variant="secondary" size="sm" icon="upload" onClick={onUploadCover}>
                  {board.cover ? 'Trocar capa' : 'Adicionar capa'}
                </Button>
                {board.cover && (
                  <Button variant="ghost" size="sm" icon="trash" onClick={onRemoveCover}>
                    Remover
                  </Button>
                )}
              </div>
              <p className="cover-picker__hint">Use uma foto ou GIF como miniatura deste quadro.</p>
            </div>
          </div>
        </div>

        <div className="form__row">
          <label className="field">
            <span className="field__label">Espaço de trabalho</span>
            <select
              className="select"
              value={workspaceId}
              onChange={(event) => {
                setWorkspaceId(event.target.value);
                setFolderId(null);
              }}
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field__label">Pasta</span>
            <select
              className="select"
              value={folderId ?? ''}
              onChange={(event) => setFolderId(event.target.value || null)}
            >
              <option value="">Sem pasta</option>
              {workspaceFolders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="field field--fieldset">
          <legend className="field__label">Cor de destaque</legend>
          <div className="swatch-row">
            {ACCENTS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`swatch ${accent === option.value ? 'is-active' : ''}`.trim()}
                style={{ background: option.value }}
                aria-label={option.name}
                aria-pressed={accent === option.value}
                title={option.name}
                onClick={() => setAccent(option.value)}
              />
            ))}
          </div>
        </fieldset>

        <div className="settings-note">
          <Icon name="info" size={16} />
          <p>
            Para mover o quadro de pasta, use os campos acima. As alterações são salvas neste navegador
            automaticamente.
          </p>
        </div>
      </form>
    </Modal>
  );
}

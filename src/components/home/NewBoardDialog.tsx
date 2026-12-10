import { useEffect, useMemo, useRef, useState } from 'react';
import type { Folder, Workspace } from '../../types';
import { ACCENTS } from '../../data/palette';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export interface NewBoardInput {
  title: string;
  description: string;
  workspaceId: string;
  folderId: string | null;
  accent: string;
}

interface NewBoardDialogProps {
  open: boolean;
  workspaces: Workspace[];
  folders: Folder[];
  defaultWorkspaceId: string;
  defaultFolderId?: string | null;
  onClose: () => void;
  onCreate: (input: NewBoardInput) => void;
}

export function NewBoardDialog({
  open,
  workspaces,
  folders,
  defaultWorkspaceId,
  defaultFolderId = null,
  onClose,
  onCreate,
}: NewBoardDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId);
  const [folderId, setFolderId] = useState<string | null>(defaultFolderId);
  const [accent, setAccent] = useState<string>(ACCENTS[1].value);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDescription('');
    setWorkspaceId(defaultWorkspaceId);
    setFolderId(defaultFolderId);
    setAccent(ACCENTS[1].value);
  }, [open, defaultWorkspaceId, defaultFolderId]);

  const workspaceFolders = useMemo(
    () => folders.filter((folder) => folder.workspaceId === workspaceId),
    [folders, workspaceId],
  );

  const canCreate = title.trim().length > 0;

  const submit = () => {
    if (!canCreate) return;
    onCreate({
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
      title="Novo quadro"
      description="Crie um espaço em branco e comece a organizar suas ideias."
      onClose={onClose}
      initialFocus={titleRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" icon="plus" onClick={submit} disabled={!canCreate}>
            Criar quadro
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
            ref={titleRef}
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Identidade visual"
            maxLength={80}
            required
          />
        </label>

        <label className="field">
          <span className="field__label">Descrição <span className="field__optional">opcional</span></span>
          <textarea
            className="textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Um resumo do que este quadro reúne."
            rows={2}
            maxLength={240}
          />
        </label>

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
      </form>
    </Modal>
  );
}

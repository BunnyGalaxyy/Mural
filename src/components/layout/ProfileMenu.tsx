import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { useApp } from '../../state/store';
import { useToast } from '../../state/toast';
import { resolveImageSrc, saveImage } from '../../data/imageStore';
import { processImageFile } from '../../utils/image';
import { Icon } from '../icons';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

const ACCEPTED_PHOTO_TYPES = 'image/png,image/jpeg,image/webp,image/gif';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileMenu() {
  const { data, dispatch } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftImage, setDraftImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuId = useId();

  const profileName = data.settings.profileName.trim();
  const profileImage = resolveImageSrc(data.settings.profileImage);
  const draftPreview = resolveImageSrc(draftImage);
  const initials = getInitials(profileName);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>('.profile-menu__trigger')?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const openEditor = () => {
    setOpen(false);
    setDraftName(profileName);
    setDraftImage(data.settings.profileImage);
    setEditing(true);
  };

  const onPhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const processed = await processImageFile(file);
      const stored = await saveImage(processed);
      setDraftImage(stored);
    } catch (error) {
      toast.notify(
        error instanceof Error ? error.message : 'Não foi possível usar esta imagem como foto de perfil.',
        { tone: 'error', duration: 7000 },
      );
    } finally {
      setUploading(false);
    }
  };

  const saveProfile = () => {
    if (uploading) return;
    dispatch({
      type: 'settings/update',
      patch: { profileName: draftName.trim(), profileImage: draftImage },
    });
    setEditing(false);
    toast.notify('Perfil atualizado.', { tone: 'success' });
  };

  return (
    <>
      <div className="menu menu--end" ref={rootRef}>
        <button
          type="button"
          className="topbar__avatar profile-menu__trigger"
          aria-label={profileName ? `Abrir perfil de ${profileName}` : 'Abrir perfil'}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          title={profileName || 'Seu perfil'}
          onClick={() => setOpen((value) => !value)}
        >
          {profileImage ? (
            <img className="profile-menu__photo" src={profileImage} alt="" />
          ) : (
            initials || <Icon name="user" size={14} />
          )}
        </button>

        {open && (
          <div id={menuId} className="menu__panel profile-menu__panel" role="menu" ref={panelRef}>
            <div className="profile-menu__head">
              <span className="profile-menu__avatar" aria-hidden="true">
                {profileImage ? (
                  <img className="profile-menu__photo" src={profileImage} alt="" />
                ) : (
                  initials || <Icon name="user" size={18} />
                )}
              </span>
              <span className="profile-menu__identity">
                <strong>{profileName || 'Seu perfil'}</strong>
                <span>Conta local neste dispositivo</span>
              </span>
            </div>

            <div className="profile-menu__divider" role="separator" />

            <button type="button" role="menuitem" className="menu__item" onClick={openEditor}>
              <Icon name="pencil" size={15} />
              <span className="menu__label">Editar perfil</span>
            </button>
          </div>
        )}
      </div>

      <Modal
        open={editing}
        title="Editar perfil"
        description="Escolha uma foto e um nome. Tudo fica salvo só neste dispositivo."
        onClose={() => setEditing(false)}
        size="sm"
        initialFocus={nameInputRef}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button variant="primary" icon="check" onClick={saveProfile} disabled={uploading}>
              Salvar
            </Button>
          </>
        }
      >
        <div className="profile-editor__photo">
          <span className="profile-editor__preview">
            {draftPreview ? (
              <img src={draftPreview} alt="Prévia da foto de perfil" />
            ) : (
              <Icon name="user" size={30} />
            )}
          </span>
          <div className="profile-editor__photo-actions">
            <div className="profile-editor__photo-buttons">
              <Button
                variant="secondary"
                size="sm"
                icon="upload"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? 'Processando…' : draftImage ? 'Trocar foto' : 'Escolher foto'}
              </Button>
              {draftImage && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon="trash"
                  disabled={uploading}
                  onClick={() => setDraftImage('')}
                >
                  Remover
                </Button>
              )}
            </div>
            <span className="field__hint">PNG, JPG, WEBP ou GIF. A imagem é ajustada automaticamente.</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_PHOTO_TYPES}
            hidden
            onChange={onPhotoChange}
          />
        </div>

        <label className="field">
          <span className="field__label">Nome de exibição</span>
          <input
            ref={nameInputRef}
            className="input"
            type="text"
            value={draftName}
            maxLength={40}
            placeholder="Como você quer ser chamado?"
            onChange={(event) => setDraftName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                saveProfile();
              }
            }}
          />
          <span className="field__hint">Deixe em branco para usar apenas a foto ou o ícone no topo.</span>
        </label>
      </Modal>
    </>
  );
}

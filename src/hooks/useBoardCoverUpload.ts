import { useCallback, useRef, useState, type ChangeEvent } from 'react';
import { useApp } from '../state/store';
import { useToast } from '../state/toast';
import { saveImage } from '../data/imageStore';
import { processImageFile } from '../utils/image';

export const COVER_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';

/**
 * Handles board cover uploads. The returned input must be rendered once in the
 * view; calling `requestUpload(boardId)` opens the file picker for that board.
 */
export function useBoardCoverUpload() {
  const { dispatch } = useApp();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const requestUpload = useCallback((boardId: string) => {
    targetRef.current = boardId;
    const input = inputRef.current;
    if (!input) return;
    input.value = '';
    input.click();
  }, []);

  const onChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      const boardId = targetRef.current;
      targetRef.current = null;
      if (!file || !boardId) return;

      setUploading(true);
      try {
        const processed = await processImageFile(file);
        const cover = await saveImage(processed);
        dispatch({ type: 'board/update', boardId, patch: { cover } });
        toast.notify('Capa do quadro atualizada.', { tone: 'success' });
      } catch (error) {
        toast.notify(
          error instanceof Error ? error.message : 'Não foi possível usar esta imagem como capa.',
          { tone: 'error', duration: 7000 },
        );
      } finally {
        setUploading(false);
      }
    },
    [dispatch, toast],
  );

  const removeCover = useCallback(
    (boardId: string) => {
      dispatch({ type: 'board/update', boardId, patch: { cover: '' } });
      toast.notify('Capa do quadro removida.', { tone: 'info' });
    },
    [dispatch, toast],
  );

  return { inputRef, requestUpload, onChange, removeCover, uploading };
}

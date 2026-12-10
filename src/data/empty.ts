import type { AppData } from '../types';

export function createEmptyData(): AppData {
  const now = new Date().toISOString();
  const workspaceId = 'ws_meu_espaco';
  return {
    version: 1,
    workspaces: [{ id: workspaceId, name: 'Meu espaço', color: '#6f9bf5', createdAt: now }],
    folders: [],
    boards: [],
    settings: { boardSort: 'updated', view: 'grid', lastWorkspaceId: workspaceId, profileName: '', profileImage: '' },
  };
}

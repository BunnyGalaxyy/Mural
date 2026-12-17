import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { AppData } from '../types';
import type { AppAction } from './reducer';
import { appHistoryReducer } from './history';
import { createSeedData } from '../data/seed';
import { createEmptyData } from '../data/empty';
import { repository, type BoardRepository } from '../data/repository';
import { clearImages, hydrateImageUrls, migrateInlineImages, pruneImages } from '../data/imageStore';
import { useToast } from './toast';

export type SaveStatus = 'loading' | 'saving' | 'saved' | 'error';
export type ResetMode = 'demo' | 'empty';

interface AppContextValue {
  data: AppData;
  ready: boolean;
  dispatch: Dispatch<AppAction>;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  saveError: string | null;
  retrySave: () => void;
  resetData: (mode: ResetMode) => Promise<void>;
  /** True only on the very first run, before the user picks empty or demo. */
  needsOnboarding: boolean;
  startWith: (mode: ResetMode) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  repo = repository,
}: {
  children: ReactNode;
  repo?: BoardRepository;
}) {
  const toast = useToast();
  const [history, dispatch] = useReducer(appHistoryReducer, null);
  const data = history?.present ?? null;
  const canUndo = (history?.past.length ?? 0) > 0;
  const canRedo = (history?.future.length ?? 0) > 0;
  const [ready, setReady] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('loading');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const skipNextSave = useRef(true);
  const saveSequence = useRef(0);
  const lastErrorMessage = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const stored = await repo.load();
        if (cancelled) return;

        if (stored) {
          const migrated = await migrateInlineImages(stored);
          if (cancelled) return;

          await hydrateImageUrls();
          if (cancelled) return;

          // Persist the slimmed workspace right away so localStorage stops
          // carrying inline images. Content-addressed ids make this idempotent.
          let migratedSaved = true;
          if (migrated.changed) {
            try {
              await repo.save(migrated.data);
            } catch {
              migratedSaved = false;
            }
          }

          skipNextSave.current = migratedSaved;
          dispatch({ type: 'data/replace', data: migrated.data });
          setSaveStatus('saved');
          setLastSavedAt(new Date().toISOString());
        } else {
          // First run: show the welcome choice before saving anything, so the
          // app never starts with sample content the person did not ask for.
          skipNextSave.current = true;
          dispatch({ type: 'data/replace', data: createEmptyData() });
          setNeedsOnboarding(true);
          setSaveStatus('saved');
        }
      } catch (error) {
        if (cancelled) return;
        const message =
          error instanceof Error
            ? `${error.message} Os dados de demonstração foram carregados para você continuar trabalhando.`
            : 'Não foi possível carregar os dados salvos. Carregamos a demonstração.';
        toast.notify(message, { tone: 'error', duration: 10000 });
        const fallback = await migrateInlineImages(createSeedData());
        if (cancelled) return;
        skipNextSave.current = true;
        dispatch({ type: 'data/replace', data: fallback.data });
        setSaveStatus('saved');
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
    // Only run once per repository instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo]);

  useEffect(() => {
    if (!ready || !data || needsOnboarding) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    setSaveStatus('saving');
    setSaveError(null);
    const sequence = ++saveSequence.current;
    const timer = window.setTimeout(async () => {
      try {
        await repo.save(data);
        if (sequence !== saveSequence.current) return;
        setSaveStatus('saved');
        setLastSavedAt(new Date().toISOString());
        lastErrorMessage.current = null;
        void pruneImages(data);
      } catch (error) {
        if (sequence !== saveSequence.current) return;
        const message = error instanceof Error ? error.message : 'Não foi possível salvar as alterações.';
        setSaveStatus('error');
        setSaveError(message);

        if (lastErrorMessage.current !== message) {
          lastErrorMessage.current = message;
          toast.notify(message, { tone: 'error', duration: 9000 });
        }
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [data, ready, needsOnboarding, repo, toast]);

  useEffect(() => {
    if (!ready) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saveStatus === 'saving' || saveStatus === 'error') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [ready, saveStatus]);

  const retrySave = useCallback(() => {
    if (!data) return;
    setSaveStatus('saving');
    repo
      .save(data)
      .then(() => {
        setSaveStatus('saved');
        setLastSavedAt(new Date().toISOString());
        setSaveError(null);
        lastErrorMessage.current = null;
        void pruneImages(data);
        toast.notify('Alterações salvas.', { tone: 'success' });
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Não foi possível salvar.';
        setSaveStatus('error');
        setSaveError(message);
        toast.notify(message, { tone: 'error' });
      });
  }, [data, repo, toast]);

  const undo = useCallback(() => {
    if (!history || history.past.length === 0) return;
    dispatch({ type: 'history/undo' });
    toast.notify('Ação desfeita.', { tone: 'info', duration: 1800 });
  }, [history, toast]);

  const redo = useCallback(() => {
    if (!history || history.future.length === 0) return;
    dispatch({ type: 'history/redo' });
    toast.notify('Ação refeita.', { tone: 'info', duration: 1800 });
  }, [history, toast]);

  const startWith = useCallback(
    async (mode: ResetMode) => {
      const next = mode === 'demo' ? createSeedData() : createEmptyData();
      try {
        setSaveStatus('saving');
        setSaveError(null);
        await clearImages();
        const prepared = await migrateInlineImages(next);
        await repo.save(prepared.data);
        skipNextSave.current = true;
        dispatch({ type: 'data/replace', data: prepared.data });
        setNeedsOnboarding(false);
        setSaveStatus('saved');
        setLastSavedAt(new Date().toISOString());
        lastErrorMessage.current = null;
        toast.notify(
          mode === 'demo'
            ? 'Demonstração carregada. Explore os quadros para conhecer o Mural.'
            : 'Espaço em branco criado. Comece pelo seu primeiro quadro.',
          { tone: 'success' },
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível iniciar seu espaço.';
        setSaveStatus('error');
        setSaveError(message);
        toast.notify(message, { tone: 'error', duration: 9000 });
      }
    },
    [repo, toast],
  );

  const resetData = useCallback(
    async (mode: ResetMode) => {
      const next = mode === 'demo' ? createSeedData() : createEmptyData();
      try {
        await repo.reset();
        await clearImages();
        const prepared = await migrateInlineImages(next);
        await repo.save(prepared.data);
        skipNextSave.current = true;
        dispatch({ type: 'data/replace', data: prepared.data });
        setSaveStatus('saved');
        setLastSavedAt(new Date().toISOString());
        setSaveError(null);
        lastErrorMessage.current = null;
        toast.notify(
          mode === 'demo' ? 'Dados de demonstração restaurados.' : 'Todos os dados locais foram apagados.',
          { tone: 'success' },
        );
      } catch (error) {
        toast.notify(
          error instanceof Error ? error.message : 'Não foi possível reiniciar os dados locais.',
          { tone: 'error' },
        );
      }
    },
    [repo, toast],
  );

  const value = useMemo<AppContextValue | null>(
    () =>
      data
        ? {
            data,
            ready,
            dispatch,
            canUndo,
            canRedo,
            undo,
            redo,
            saveStatus,
            lastSavedAt,
            saveError,
            retrySave,
            resetData,
            needsOnboarding,
            startWith,
          }
        : null,
    [
      data,
      ready,
      canUndo,
      canRedo,
      undo,
      redo,
      saveStatus,
      lastSavedAt,
      saveError,
      retrySave,
      resetData,
      needsOnboarding,
      startWith,
    ],
  );

  if (!value) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <div className="app-loading__mark" aria-hidden="true">
          <span />
          <span />
        </div>
        <p>Carregando seu espaço…</p>
      </div>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp precisa estar dentro de <AppProvider>.');
  return context;
}

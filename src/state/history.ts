import type { AppData } from '../types';
import { appReducer, type AppAction } from './reducer';

export const HISTORY_LIMIT = 80;

export interface HistoryState {
  past: AppData[];
  present: AppData;
  future: AppData[];
}

export function createHistory(present: AppData): HistoryState {
  return { past: [], present, future: [] };
}

function pushPast(past: AppData[], snapshot: AppData): AppData[] {
  return [...past, snapshot].slice(-HISTORY_LIMIT);
}

/**
 * Wraps the app reducer with undo/redo snapshots. Every state-changing action
 * becomes one history step (use a `batch` action for multi-action flows), and
 * replacing the whole workspace (reset, onboarding, hydration) clears history.
 */
export function appHistoryReducer(
  state: HistoryState | null,
  action: AppAction,
): HistoryState | null {
  if (!state) {
    return action.type === 'data/replace' ? createHistory(action.data) : state;
  }

  if (action.type === 'data/replace') {
    return createHistory(action.data);
  }

  if (action.type === 'history/undo') {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
    };
  }

  if (action.type === 'history/redo') {
    if (state.future.length === 0) return state;
    const [next, ...rest] = state.future;
    return {
      past: pushPast(state.past, state.present),
      present: next,
      future: rest,
    };
  }

  const next = appReducer(state.present, action);
  if (next === state.present) return state;

  return {
    past: pushPast(state.past, state.present),
    present: next,
    future: [],
  };
}

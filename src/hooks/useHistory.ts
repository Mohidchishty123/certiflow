import { useCallback, useRef, useState } from 'react';

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

const MAX_HISTORY = 50;

export function useHistory<T>(initialPresent: T) {
  const [state, setState] = useState<HistoryState<T>>({
    past: [],
    present: initialPresent,
    future: [],
  });

  const presentRef = useRef(state.present);
  presentRef.current = state.present;

  const set = useCallback((next: T | ((prev: T) => T), recordHistory = true) => {
    setState((curr) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(curr.present) : next;
      if (resolved === curr.present) return curr;
      if (!recordHistory) {
        return { ...curr, present: resolved };
      }
      const nextPast = [...curr.past, curr.present].slice(-MAX_HISTORY);
      return {
        past: nextPast,
        present: resolved,
        future: [],
      };
    });
  }, []);

  const reset = useCallback((nextPresent: T) => {
    setState({
      past: [],
      present: nextPresent,
      future: [],
    });
  }, []);

  const undo = useCallback(() => {
    setState((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      const newPast = curr.past.slice(0, -1);
      return {
        past: newPast,
        present: previous,
        future: [curr.present, ...curr.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      const newFuture = curr.future.slice(1);
      return {
        past: [...curr.past, curr.present].slice(-MAX_HISTORY),
        present: next,
        future: newFuture,
      };
    });
  }, []);

  return {
    state: state.present,
    set,
    reset,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

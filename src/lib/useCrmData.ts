import { useCallback, useEffect, useRef, useState } from 'react';
import { type CrmData } from './types';
import { loadData, onDataChanged, saveData } from './storage';

export interface UseCrmData {
  data: CrmData | null;
  update: (updater: (prev: CrmData) => CrmData) => void;
}

export function useCrmData(): UseCrmData {
  const [data, setData] = useState<CrmData | null>(null);
  const dataRef = useRef<CrmData | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    let active = true;
    loadData().then((loaded) => {
      if (active) setData(loaded);
    });
    const unsubscribe = onDataChanged((next) => setData(next));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const update = useCallback((updater: (prev: CrmData) => CrmData) => {
    const current = dataRef.current;
    if (!current) return;
    const next = updater(current);
    dataRef.current = next;
    setData(next);
    void saveData(next);
  }, []);

  return { data, update };
}

import { useCallback, useState, type ReactNode } from 'react';
import { loadProgress, saveProgress, type Progress } from './progress';
import { ProgressContext } from './progressContext';

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);
  return <ProgressContext.Provider value={{ progress, update }}>{children}</ProgressContext.Provider>;
}

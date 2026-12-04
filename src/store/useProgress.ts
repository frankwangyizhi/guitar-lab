import { useContext } from 'react';
import { ProgressContext, type ProgressCtx } from './progressContext';

export function useProgress(): ProgressCtx {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress 必须在 <ProgressProvider> 里使用');
  return ctx;
}

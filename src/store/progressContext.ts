import { createContext } from 'react';
import type { Progress } from './progress';

export type ProgressCtx = { progress: Progress; update: (fn: (p: Progress) => Progress) => void };

export const ProgressContext = createContext<ProgressCtx | null>(null);

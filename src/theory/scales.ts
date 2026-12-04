import { Scale } from 'tonal';

export type ScaleType = 'major' | 'minor' | 'major pentatonic' | 'minor pentatonic';

export function scaleNotes(tonic: string, type: ScaleType): string[] {
  return Scale.get(`${tonic} ${type}`).notes;
}

/**
 * 原声吉他采样（University of Iowa MIS 录音，经 tonejs-instruments 整理，CC BY 3.0）。
 * 每隔 3 个半音一个，中间的音由 Tone.Sampler 变调补出。出处见 public/samples/guitar-acoustic/CREDITS.txt。
 */
export const SAMPLE_BASE_URL = `${import.meta.env.BASE_URL}samples/guitar-acoustic/`;

export const SAMPLE_FILES: Record<string, string> = {
  E2: 'E2.mp3',
  G2: 'G2.mp3',
  'A#2': 'As2.mp3',
  'C#3': 'Cs3.mp3',
  E3: 'E3.mp3',
  G3: 'G3.mp3',
  'A#3': 'As3.mp3',
  'C#4': 'Cs4.mp3',
  E4: 'E4.mp3',
  G4: 'G4.mp3',
  'A#4': 'As4.mp3',
  'C#5': 'Cs5.mp3',
};

import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-chord-types';
import { lesson4 } from './04-caged';
import { lesson5 } from './05-diatonic';
import { lesson6 } from './06-progressions';
import { lesson7 } from './07-scale-boxes';
import { lesson8 } from './08-modes';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5, lesson6, lesson7, lesson8];

import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-caged';
import { lesson4 } from './04-diatonic';
import { lesson5 } from './05-progressions';
import { lesson6 } from './06-scale-boxes';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5, lesson6];

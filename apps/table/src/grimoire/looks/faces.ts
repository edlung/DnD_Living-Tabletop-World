import type { Face } from './types.ts';

/** The letters of each face; how wide a word stands in them is in `styles/faces.css`. */
export const FACES: Readonly<Record<Face, string>> = {
  gothic: "'LTW Gotik', 'UnifrakturCook', 'Old Standard TT', serif",
  tale: "'Kurale', 'Old Standard TT', serif",
  legend: "'Forum', 'Old Standard TT', serif",
  classic: "'Philosopher', 'Old Standard TT', serif",
  print: "'Oranienbaum', 'Old Standard TT', serif",
  machine: "'Jura', 'Old Standard TT', sans-serif",
};

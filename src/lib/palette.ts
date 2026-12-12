export interface TaskColor {
  fill: string;
  ink: string;
}

/** Pastel chip palette from DESIGN.md: mint, lavender, butter, blush, sage. */
export const TASK_COLORS: TaskColor[] = [
  { fill: '#DDEBE1', ink: '#3F6B52' },
  { fill: '#E7E1F1', ink: '#5B4B7A' },
  { fill: '#F6ECD2', ink: '#7A6234' },
  { fill: '#FADEE6', ink: '#8E3F49' },
  { fill: '#E3EADF', ink: '#4F6350' },
];

/**
 * Stable pastel color for a long task. Derived from the title so the palette
 * survives a demo reset without touching the stored schema.
 */
export function taskColor(seed: string): TaskColor {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return TASK_COLORS[hash % TASK_COLORS.length];
}

export type DragPayload =
  | { kind: 'deadline'; taskId: string; date: string }
  | { kind: 'step'; taskId: string; stepId: string; date: string; min: string; max: string }
  | { kind: 'long'; taskId: string; start: string; end: string };

export function dragId(payload: DragPayload): string {
  if (payload.kind === 'deadline') return `deadline:${payload.taskId}`;
  if (payload.kind === 'step') return `step:${payload.taskId}:${payload.stepId}`;
  return `long:${payload.taskId}`;
}

/** Date under a viewport point. Works over day cells and over lane/band rows. */
export function dateFromPoint(x: number, y: number): string | null {
  const element = document.elementFromPoint(x, y);
  if (!(element instanceof Element)) return null;

  const cell = element.closest<HTMLElement>('[data-day]');
  if (cell?.dataset.day) return cell.dataset.day;

  const week = element.closest('.week');
  if (!week) return null;
  const cells = week.querySelectorAll<HTMLElement>('[data-day]');
  if (cells.length === 0) return null;
  const first = cells[0].getBoundingClientRect();
  const index = Math.min(
    cells.length - 1,
    Math.max(0, Math.floor((x - first.left) / first.width)),
  );
  return cells[index].dataset.day ?? null;
}

export function pointerFromEvent(event: Event): { x: number; y: number } | null {
  if (event instanceof MouseEvent) return { x: event.clientX, y: event.clientY };
  const touch = (event as TouchEvent).changedTouches?.[0];
  if (touch) return { x: touch.clientX, y: touch.clientY };
  return null;
}

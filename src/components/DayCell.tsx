import { useDroppable } from '@dnd-kit/core';
import { AnimatePresence } from 'motion/react';
import { dayLabel } from '@/lib/dates';
import { dragId, type DragPayload } from '@/lib/drag';
import { taskColor } from '@/lib/palette';
import type { DayEntry, DayLoadLevel } from '@/lib/plan';
import { EMPTY_DAY, dayLoad, dayLoadLabel, sortDeadlines } from '@/lib/plan';
import { TaskChip } from './TaskChip';

interface DayCellProps {
  day: string;
  entry: DayEntry | undefined;
  isToday: boolean;
  isSelected: boolean;
  isOutside: boolean;
  hasOverdue: boolean;
  holiday?: string;
  isDropTarget: boolean;
  onSelect(day: string): void;
}

interface CellItem {
  title: string;
  done: boolean;
  deadline: boolean;
  payload: DragPayload;
  fill?: string;
  ink?: string;
}

const MAX_CHIPS = 2;

const pipsForLevel = (level: DayLoadLevel): number => {
  if (level === 'light') return 1;
  if (level === 'busy') return 2;
  if (level === 'heavy') return 3;
  return 0;
};

export function DayCell({
  day,
  entry,
  isToday,
  isSelected,
  isOutside,
  hasOverdue,
  holiday,
  isDropTarget,
  onSelect,
}: DayCellProps) {
  const { setNodeRef, isOver } = useDroppable({ id: day });
  const load = dayLoad(entry ?? EMPTY_DAY);

  const items: CellItem[] = [];
  sortDeadlines(entry?.deadlines ?? []).forEach((task) => {
    items.push({
      title: task.title,
      done: task.done,
      deadline: true,
      payload: { kind: 'deadline', taskId: task.id, date: day },
    });
  });
  entry?.steps.forEach(({ task, step }) => {
    const color = taskColor(task.title);
    items.push({
      title: step.title,
      done: step.done,
      deadline: false,
      payload: {
        kind: 'step',
        taskId: task.id,
        stepId: step.id,
        date: day,
        min: task.start,
        max: task.end,
      },
      fill: color.fill,
      ink: color.ink,
    });
  });

  const shown = items.slice(0, MAX_CHIPS);
  const extra = items.length - shown.length;

  const classes = ['cell'];
  if (isOutside) classes.push('cell--outside');
  if (isToday) classes.push('cell--today');
  if (isSelected) classes.push('cell--selected');
  if (isDropTarget || isOver) classes.push('cell--drop');

  const labelParts = [dayLabel(day)];
  if (holiday) labelParts.push(holiday);
  if (items.length > 0) labelParts.push(`${items.length} item${items.length === 1 ? '' : 's'}`);
  if (load.total > 0) labelParts.push(dayLoadLabel(load.level).toLowerCase());
  const label = labelParts.join(', ');

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={classes.join(' ')}
      data-day={day}
      onClick={() => onSelect(day)}
      aria-label={label}
      aria-pressed={isSelected}
    >
      <span className="cell__num">{Number(day.slice(8, 10))}</span>
      <span className="cell__chips">
        {/* Праздник — подпись дня, а не задача: без dnd-хука, без правки и удаления. */}
        {holiday && (
          <span className="chip chip--holiday" title={holiday}>
            {holiday}
          </span>
        )}
        <AnimatePresence initial={false}>
          {shown.map((item) => (
            <TaskChip
              key={dragId(item.payload)}
              title={item.title}
              done={item.done}
              deadline={item.deadline}
              payload={item.payload}
              fill={item.fill}
              ink={item.ink}
            />
          ))}
        </AnimatePresence>
        {extra > 0 && <span className="cell__more">+{extra}</span>}
      </span>
      {load.total > 0 && (
        <span className="cell__load" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={
                index < pipsForLevel(load.level) ? 'load-pip load-pip--on' : 'load-pip'
              }
            />
          ))}
        </span>
      )}
      {hasOverdue && <span className="cell__late" aria-hidden="true" />}
    </button>
  );
}

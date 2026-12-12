import { useDraggable } from '@dnd-kit/core';
import { taskColor } from '@/lib/palette';
import type { LongTask } from '@/types';

interface TaskBandProps {
  task: LongTask;
  style: React.CSSProperties;
  className: string;
}

export function TaskBand({ task, style, className }: TaskBandProps) {
  const color = taskColor(task.title);
  const { listeners, setNodeRef, isDragging } = useDraggable({
    id: `long:${task.id}`,
    data: {
      payload: { kind: 'long', taskId: task.id, start: task.start, end: task.end },
      title: task.title,
      fill: color.fill,
      ink: color.ink,
    },
  });

  return (
    <span
      ref={setNodeRef}
      {...listeners}
      className={[className, isDragging ? 'band--ghost' : ''].filter(Boolean).join(' ')}
      style={style}
    >
      {task.title}
    </span>
  );
}

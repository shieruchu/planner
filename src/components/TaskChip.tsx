import { useDraggable } from '@dnd-kit/core';
import { motion } from 'motion/react';
import { dragId, type DragPayload } from '@/lib/drag';
import { useEnterExit } from '@/lib/motion';

interface TaskChipProps {
  title: string;
  done: boolean;
  deadline: boolean;
  payload: DragPayload;
  fill?: string;
  ink?: string;
}

export function TaskChip({ title, done, deadline, payload, fill, ink }: TaskChipProps) {
  const preset = useEnterExit();
  const { listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId(payload),
    data: { payload, title, fill, ink, deadline },
  });

  return (
    <motion.span
      ref={setNodeRef}
      {...preset}
      {...listeners}
      className={[
        'chip',
        deadline ? 'chip--deadline' : '',
        done ? 'chip--done' : '',
        isDragging ? 'chip--ghost' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={fill ? { background: fill, color: ink } : undefined}
    >
      {title}
    </motion.span>
  );
}

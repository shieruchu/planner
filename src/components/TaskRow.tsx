import { motion } from 'motion/react';
import { Pencil, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useEnterExit } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface TaskRowProps {
  title: string;
  meta?: string;
  lead?: string;
  done: boolean;
  tone: 'deadline' | 'step' | 'overdue';
  badge?: string;
  onToggle(): void;
  onEdit(): void;
  onDelete(): void;
}

export function TaskRow({
  title,
  meta,
  lead,
  done,
  tone,
  badge,
  onToggle,
  onEdit,
  onDelete,
}: TaskRowProps) {
  const preset = useEnterExit();

  return (
    <motion.li
      layout="position"
      {...preset}
      className="flex items-start gap-1 border-t border-border py-1 first:border-t-0"
    >
      {lead && (
        <span className="w-[42px] shrink-0 pt-3.5 text-[11px] tabular-nums text-muted-foreground">
          {lead}
        </span>
      )}
      <label className="grid h-11 w-11 shrink-0 place-items-center">
        <Checkbox
          checked={done}
          onCheckedChange={() => onToggle()}
          aria-label={`${done ? 'Unmark' : 'Mark'} "${title}" as done`}
          className={cn(
            'h-6 w-6 rounded-[8px] border-[1.5px] border-[#CFC3B2]',
            'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
          )}
        />
      </label>
      <span className="min-w-0 flex-1 py-2">
        <span
          className={cn(
            'block text-[15px] leading-snug [overflow-wrap:anywhere]',
            done && 'text-[#9A8B7C] line-through',
          )}
        >
          {title}
        </span>
        {(badge || meta) && (
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {badge && (
              <Badge
                variant="secondary"
                className={cn(
                  'h-5 rounded-full px-2 text-[9px] font-semibold uppercase tracking-[0.08em] shadow-none',
                  tone === 'overdue' && 'bg-[#FADEE6] text-[#8E3F49]',
                )}
              >
                {badge}
              </Badge>
            )}
            {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Edit "${title}"`}
          onClick={onEdit}
          className="h-11 w-11 rounded-full text-muted-foreground shadow-none"
        >
          <Pencil size={16} strokeWidth={1.6} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Delete "${title}"`}
          onClick={onDelete}
          className="h-11 w-11 rounded-full text-muted-foreground shadow-none"
        >
          <X size={16} strokeWidth={1.6} />
        </Button>
      </span>
    </motion.li>
  );
}

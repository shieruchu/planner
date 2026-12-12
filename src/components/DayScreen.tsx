import { useEffect } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { DayExtras } from '@/hooks/useDayExtras';
import { dayLabel, relativeDayLabel, shortDayLabel } from '@/lib/dates';
import type { DayLoad } from '@/lib/plan';
import { dayLoadLabel, sortDeadlines, taskProgress } from '@/lib/plan';
import type { DeadlineTask, LongTask, Task } from '@/types';
import { DayContext } from './DayContext';
import { Progress } from './Progress';
import { TaskList } from './TaskList';
import { TaskRow } from './TaskRow';

interface DayScreenProps {
  day: string;
  today: string;
  load: DayLoad;
  deadlines: DeadlineTask[];
  longs: LongTask[];
  extras: DayExtras;
  onClose(): void;
  onAdd(): void;
  onToggleDeadline(id: string): void;
  onToggleStep(taskId: string, stepId: string): void;
  onEdit(task: Task): void;
  onDelete(task: Task): void;
}

export function DayScreen({
  day,
  today,
  load,
  deadlines,
  longs,
  extras,
  onClose,
  onAdd,
  onToggleDeadline,
  onToggleStep,
  onEdit,
  onDelete,
}: DayScreenProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('.modal-sheet')) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const isEmpty = deadlines.length === 0 && longs.length === 0;
  const sortedDeadlines = sortDeadlines(deadlines);
  const summary = `${deadlines.length} deadline${deadlines.length === 1 ? '' : 's'} · ${longs.length} task${longs.length === 1 ? '' : 's'}`;

  return (
    <section
      className="day-screen"
      role="dialog"
      aria-modal="true"
      aria-label={`All tasks for ${dayLabel(day)}`}
    >
      <div className="day-screen__inner">
        <header className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to calendar"
            onClick={onClose}
            className="h-11 w-11 shrink-0 rounded-full border-border bg-card shadow-none"
          >
            <ChevronLeft size={20} strokeWidth={1.8} />
          </Button>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-medium leading-tight tracking-[-0.01em]">
              {dayLabel(day)}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {relativeDayLabel(day, today)} · {summary} · {dayLoadLabel(load.level)}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            aria-label="Add task"
            onClick={onAdd}
            className="h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground shadow-none hover:bg-[#7E414B]"
          >
            <Plus size={20} strokeWidth={2} />
          </Button>
        </header>

        <DayContext extras={extras} className="px-1" />

        <Card className="gap-0 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
          <p className="eyebrow mb-1">Deadlines</p>
          {deadlines.length === 0 ? (
            <p className="py-1 text-[13px] text-muted-foreground">No deadlines.</p>
          ) : (
            <TaskList>
              {sortedDeadlines.map((task) => (
                <TaskRow
                  key={task.id}
                  tone="deadline"
                  lead={task.time}
                  title={task.title}
                  done={task.done}
                  onToggle={() => onToggleDeadline(task.id)}
                  onEdit={() => onEdit(task)}
                  onDelete={() => onDelete(task)}
                />
              ))}
            </TaskList>
          )}
        </Card>

        <Card className="gap-0 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
          <p className="eyebrow mb-1">Long tasks</p>
          {longs.length === 0 ? (
            <p className="py-1 text-[13px] text-muted-foreground">No long tasks.</p>
          ) : (
            longs.map((task) => {
              const progress = taskProgress(task);
              return (
                <div className="pt-1" key={task.id}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 text-sm font-semibold">{task.title}</span>
                    <Progress done={progress.done} total={progress.total} />
                  </div>
                  <p className="mb-1 text-[11px] text-muted-foreground">
                    {shortDayLabel(task.start)} – {shortDayLabel(task.end)}
                  </p>
                  <TaskList>
                    {[...task.steps]
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((step) => {
                        const late = !step.done && step.date < today;
                        return (
                          <TaskRow
                            key={step.id}
                            tone={late ? 'overdue' : 'step'}
                            lead={shortDayLabel(step.date)}
                            title={step.title}
                            badge={late ? 'overdue' : undefined}
                            done={step.done}
                            onToggle={() => onToggleStep(task.id, step.id)}
                            onEdit={() => onEdit(task)}
                            onDelete={() => onDelete(task)}
                          />
                        );
                      })}
                  </TaskList>
                </div>
              );
            })
          )}
        </Card>

        {isEmpty && (
          <p className="px-1 py-2 text-sm text-muted-foreground">Nothing for this day.</p>
        )}
      </div>
    </section>
  );
}

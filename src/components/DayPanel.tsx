import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { DayExtras } from '@/hooks/useDayExtras';
import { dayLabel, relativeDayLabel, shortDayLabel } from '@/lib/dates';
import type { DayEntry, DayLoad, OverdueItem } from '@/lib/plan';
import { dayLoadLabel, groupStepsByTask, sortDeadlines, taskProgress } from '@/lib/plan';
import type { Task } from '@/types';
import { DayContext } from './DayContext';
import { Progress } from './Progress';
import { TaskList } from './TaskList';
import { TaskRow } from './TaskRow';

interface DayPanelProps {
  panelRef: RefObject<HTMLElement | null>;
  day: string;
  today: string;
  entry: DayEntry;
  load: DayLoad;
  overdue: OverdueItem[];
  extras: DayExtras;
  onOpenDay(): void;
  onToggleDeadline(id: string): void;
  onToggleStep(taskId: string, stepId: string): void;
  onEdit(task: Task): void;
  onDelete(task: Task): void;
}

export function DayPanel({
  panelRef,
  day,
  today,
  entry,
  load,
  overdue,
  extras,
  onOpenDay,
  onToggleDeadline,
  onToggleStep,
  onEdit,
  onDelete,
}: DayPanelProps) {
  const groups = groupStepsByTask(entry.steps);
  const deadlines = sortDeadlines(entry.deadlines);
  const isEmpty = deadlines.length === 0 && groups.length === 0 && overdue.length === 0;
  const loadLabel = dayLoadLabel(load.level);
  const loadText =
    load.total === 0
      ? loadLabel
      : `${loadLabel} · ${load.total} item${load.total === 1 ? '' : 's'}${
          load.timed > 0 ? ` · ${load.timed} timed` : ''
        }`;

  return (
    <section
      className="flex scroll-mt-2 flex-col gap-2.5"
      ref={panelRef}
      aria-label={`Tasks for ${dayLabel(day)}`}
    >
      <header className="flex items-start justify-between gap-2 px-0.5 pt-1">
        <div>
          <h2 className="font-display text-2xl font-medium leading-tight tracking-[-0.01em]">
            {dayLabel(day)}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {relativeDayLabel(day, today)} · {loadText}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onOpenDay}
          className="h-11 shrink-0 rounded-full border-border bg-card px-4 text-sm font-semibold shadow-none"
        >
          Open day
        </Button>
      </header>

      <DayContext extras={extras} />

      {overdue.length > 0 && (
        <Card className="gap-0 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
          <p className="eyebrow mb-1">Overdue</p>
          <TaskList>
            {overdue.map((item) =>
              item.kind === 'deadline' ? (
                <TaskRow
                  key={`deadline-${item.task.id}`}
                  tone="overdue"
                  lead={shortDayLabel(item.date)}
                  title={item.task.title}
                  meta="deadline"
                  badge="overdue"
                  done={false}
                  onToggle={() => onToggleDeadline(item.task.id)}
                  onEdit={() => onEdit(item.task)}
                  onDelete={() => onDelete(item.task)}
                />
              ) : (
                <TaskRow
                  key={`step-${item.task.id}-${item.step.id}`}
                  tone="overdue"
                  lead={shortDayLabel(item.date)}
                  title={item.step.title}
                  meta={item.task.title}
                  badge="overdue"
                  done={false}
                  onToggle={() => onToggleStep(item.task.id, item.step.id)}
                  onEdit={() => onEdit(item.task)}
                  onDelete={() => onDelete(item.task)}
                />
              ),
            )}
          </TaskList>
        </Card>
      )}

      {deadlines.length > 0 && (
        <Card className="gap-0 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
          <p className="eyebrow mb-1">Deadlines</p>
          <TaskList>
            {deadlines.map((task) => (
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
        </Card>
      )}

      {groups.length > 0 && (
        <Card className="gap-0 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
          <p className="eyebrow mb-1">Steps</p>
          {groups.map((group) => {
            const progress = taskProgress(group.task);
            return (
              <div className="pt-1" key={group.task.id}>
                <div className="flex items-center justify-between gap-2 pb-1">
                  <span className="min-w-0 text-sm font-semibold">{group.task.title}</span>
                  <Progress done={progress.done} total={progress.total} />
                </div>
                <TaskList>
                  {group.steps.map((step) => (
                    <TaskRow
                      key={step.id}
                      tone="step"
                      title={step.title}
                      done={step.done}
                      onToggle={() => onToggleStep(group.task.id, step.id)}
                      onEdit={() => onEdit(group.task)}
                      onDelete={() => onDelete(group.task)}
                    />
                  ))}
                </TaskList>
              </div>
            );
          })}
        </Card>
      )}

      {isEmpty && <p className="px-1 py-2 text-sm text-muted-foreground">Nothing for this day.</p>}
    </section>
  );
}

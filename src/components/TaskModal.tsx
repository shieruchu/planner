import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { diffDays, isValidIso, isValidTime, shortDayLabel, todayIso } from '@/lib/dates';
import { distributeSteps } from '@/lib/plan';
import type { Task } from '@/types';

export type TaskDraft =
  | { kind: 'deadline'; title: string; date: string; time?: string }
  | { kind: 'long'; title: string; start: string; end: string; steps: string[] };

interface TaskModalProps {
  task: Task | null;
  defaultDate: string;
  onClose(): void;
  onSubmit(draft: TaskDraft): void;
}

const parseStepLines = (value: string): string[] =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

export function TaskModal({ task, defaultDate, onClose, onSubmit }: TaskModalProps) {
  const lockedKind = task ? task.kind : null;
  // Дата «сегодня» на момент открытия шторки: от неё считается старт длинной задачи.
  const today = useMemo(() => todayIso(), []);
  // Новая длинная задача растёт от сегодняшнего дня до выбранного: выбранный день — дедлайн.
  // Для прошедшего выбранного дня старт прижимается к нему, чтобы end >= start.
  const longStartDefault = defaultDate < today ? defaultDate : today;
  const [kind, setKind] = useState<'deadline' | 'long'>(task ? task.kind : 'deadline');
  const [title, setTitle] = useState(task ? task.title : '');
  const [date, setDate] = useState(task && task.kind === 'deadline' ? task.date : defaultDate);
  const [time, setTime] = useState(
    task && task.kind === 'deadline' ? (task.time ?? '') : '',
  );
  const [start, setStart] = useState(
    task && task.kind === 'long' ? task.start : longStartDefault,
  );
  const [end, setEnd] = useState(task && task.kind === 'long' ? task.end : defaultDate);
  const [stepsText, setStepsText] = useState(
    task && task.kind === 'long' ? task.steps.map((step) => step.title).join('\n') : '',
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const stepTitles = useMemo(() => parseStepLines(stepsText), [stepsText]);
  const durationDays = isValidIso(start) && isValidIso(end) ? diffDays(start, end) + 1 : 0;
  const preview = useMemo(
    () => (durationDays > 0 ? distributeSteps(start, end, stepTitles) : []),
    [durationDays, start, end, stepTitles],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Add a title.');
      return;
    }
    if (kind === 'deadline') {
      if (!isValidIso(date)) {
        setError('Pick a valid date.');
        return;
      }
      if (time && !isValidTime(time)) {
        setError('Pick a valid time.');
        return;
      }
      onSubmit({ kind: 'deadline', title: trimmed, date, time: time || undefined });
      return;
    }
    if (!isValidIso(start) || !isValidIso(end)) {
      setError('Pick valid start and end dates.');
      return;
    }
    if (end < start) {
      setError('End date must be on or after the start date.');
      return;
    }
    onSubmit({ kind: 'long', title: trimmed, start, end, steps: stepTitles });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="modal-sheet bottom-0 left-0 right-0 top-auto w-full max-w-[560px] translate-x-0 translate-y-0 gap-0 rounded-b-none rounded-t-[28px] border-border bg-card p-0 shadow-lg sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:max-w-[440px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[24px]">
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[92vh] flex-col gap-3 overflow-y-auto px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-5 sm:px-5"
        >
          <DialogHeader className="pr-10 text-left">
            <DialogTitle className="text-lg font-semibold text-foreground">
              {task ? 'Edit task' : 'New task'}
            </DialogTitle>
          </DialogHeader>

          <ToggleGroup
            type="single"
            value={kind}
            onValueChange={(value) => {
              if (!value) return;
              const nextKind = value as 'deadline' | 'long';
              setKind(nextKind);
              // Выбрали длительную задачу: дедлайн — выбранный день, старт — сегодня.
              // Правка существующей задачи даты не подменяет (переключатель заблокирован).
              if (nextKind === 'long' && !task) {
                setStart(longStartDefault);
                setEnd(defaultDate);
              }
            }}
            disabled={lockedKind !== null}
            className="w-full rounded-full bg-muted p-1"
            aria-label="Task type"
          >
            <ToggleGroupItem
              value="deadline"
              className="h-10 flex-1 rounded-full text-sm font-semibold data-[state=on]:bg-card data-[state=on]:text-foreground"
            >
              Single day
            </ToggleGroupItem>
            <ToggleGroupItem
              value="long"
              className="h-10 flex-1 rounded-full text-sm font-semibold data-[state=on]:bg-card data-[state=on]:text-foreground"
            >
              Multi-day
            </ToggleGroupItem>
          </ToggleGroup>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="task-title" className="eyebrow">
              Title
            </Label>
            <Input
              id="task-title"
              type="text"
              value={title}
              placeholder="What needs to happen?"
              onChange={(event) => setTitle(event.target.value)}
              className="field-control h-11 border-border bg-card text-base"
            />
          </div>

          {kind === 'deadline' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task-date" className="eyebrow">
                  Date
                </Label>
                <Input
                  id="task-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="field-control h-11 border-border bg-card text-base"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex min-h-11 items-center justify-between gap-2">
                  <Label htmlFor="task-time" className="eyebrow">
                    Time (optional)
                  </Label>
                  {time && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setTime('')}
                      className="h-11 rounded-full px-2 text-xs font-semibold text-muted-foreground shadow-none"
                    >
                      All day
                    </Button>
                  )}
                </div>
                <Input
                  id="task-time"
                  type="time"
                  step={60}
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  className="field-control h-11 border-border bg-card text-base"
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty to keep the task all day.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label htmlFor="task-start" className="eyebrow">
                    Start
                  </Label>
                  <Input
                    id="task-start"
                    type="date"
                    value={start}
                    onChange={(event) => setStart(event.target.value)}
                    className="field-control h-11 border-border bg-card text-base"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label htmlFor="task-end" className="eyebrow">
                    End
                  </Label>
                  <Input
                    id="task-end"
                    type="date"
                    value={end}
                    onChange={(event) => setEnd(event.target.value)}
                    className="field-control h-11 border-border bg-card text-base"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task-steps" className="eyebrow">
                  Steps, one per line
                </Label>
                <Textarea
                  id="task-steps"
                  value={stepsText}
                  placeholder={'Book venue\nSend invites\nBuy cake'}
                  onChange={(event) => setStepsText(event.target.value)}
                  className="field-control min-h-24 border-border bg-card text-[13px] leading-relaxed"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {stepTitles.length === 0
                  ? `No steps: one "Finish ${title.trim() || '…'}" step goes on ${shortDayLabel(end)}.`
                  : `${stepTitles.length} step(s) across ${durationDays} day(s), spread evenly.`}
              </p>

              {preview.length > 0 && (
                <ul className="flex max-h-40 flex-col gap-1 overflow-auto rounded-md border border-dashed border-border px-3 py-2 text-[13px]">
                  {preview.slice(0, 6).map((item, index) => (
                    <li key={`${item.date}-${index}`} className="flex items-baseline gap-2.5">
                      <span className="w-[52px] shrink-0 text-muted-foreground">
                        {shortDayLabel(item.date)}
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{item.title}</span>
                    </li>
                  ))}
                  {preview.length > 6 && (
                    <li className="text-muted-foreground">+{preview.length - 6} more</li>
                  )}
                </ul>
              )}
            </>
          )}

          {error && <p className="text-[13px] text-destructive">{error}</p>}

          <DialogFooter className="flex-row justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 rounded-full border-border bg-card px-4 text-sm font-semibold shadow-none"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-none hover:bg-[#7E414B]"
            >
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

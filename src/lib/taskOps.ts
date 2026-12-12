import type { DeadlineTask, LongTask, Step, Task } from '../types';
import { addDays } from './dates';
import { makeId } from './ids';
import { distributeSteps } from './plan';

const buildSteps = (start: string, end: string, title: string, stepTitles: string[]): Step[] => {
  const planned =
    stepTitles.length > 0
      ? distributeSteps(start, end, stepTitles)
      : distributeSteps(start, end, [`Finish ${title}`]);
  return planned.map((item) => ({ id: makeId(), title: item.title, date: item.date, done: false }));
};

export function addDeadlineTask(
  tasks: Task[],
  title: string,
  date: string,
  time?: string,
): Task[] {
  const task: DeadlineTask = {
    id: makeId(),
    kind: 'deadline',
    title,
    date,
    ...(time ? { time } : {}),
    done: false,
    createdAt: new Date().toISOString(),
  };
  return [...tasks, task];
}

export function addLongTask(
  tasks: Task[],
  title: string,
  start: string,
  end: string,
  stepTitles: string[],
): Task[] {
  const task: LongTask = {
    id: makeId(),
    kind: 'long',
    title,
    start,
    end,
    steps: buildSteps(start, end, title, stepTitles),
    createdAt: new Date().toISOString(),
  };
  return [...tasks, task];
}

export function updateDeadlineTask(
  tasks: Task[],
  id: string,
  title: string,
  date: string,
  time?: string,
): Task[] {
  return tasks.map((task) => {
    if (task.id !== id || task.kind !== 'deadline') return task;
    const next: DeadlineTask = { ...task, title, date };
    if (time) next.time = time;
    else delete next.time;
    return next;
  });
}

export function updateLongTask(
  tasks: Task[],
  id: string,
  title: string,
  start: string,
  end: string,
  stepTitles: string[],
): Task[] {
  return tasks.map((task) => {
    if (task.id !== id || task.kind !== 'long') return task;
    const source = stepTitles.length > 0 ? stepTitles : [`Finish ${title}`];
    const planned = distributeSteps(start, end, source);
    const keepDone = planned.length === task.steps.length;
    const steps: Step[] = planned.map((item, index) => ({
      id: task.steps[index]?.id ?? makeId(),
      title: item.title,
      date: item.date,
      done: keepDone ? Boolean(task.steps[index]?.done) : false,
    }));
    return { ...task, title, start, end, steps };
  });
}

export function deleteTaskById(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function toggleDeadlineById(tasks: Task[], id: string): Task[] {
  return tasks.map((task) =>
    task.id === id && task.kind === 'deadline' ? { ...task, done: !task.done } : task,
  );
}

export function toggleStepById(tasks: Task[], taskId: string, stepId: string): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId || task.kind !== 'long') return task;
    return {
      ...task,
      steps: task.steps.map((step) => (step.id === stepId ? { ...step, done: !step.done } : step)),
    };
  });
}

export function moveDeadlineById(tasks: Task[], id: string, date: string): Task[] {
  return tasks.map((task) =>
    task.id === id && task.kind === 'deadline' ? { ...task, date } : task,
  );
}

export function moveStepById(tasks: Task[], taskId: string, stepId: string, date: string): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId || task.kind !== 'long') return task;
    return {
      ...task,
      steps: task.steps.map((step) => (step.id === stepId ? { ...step, date } : step)),
    };
  });
}

export function shiftLongById(tasks: Task[], id: string, deltaDays: number): Task[] {
  if (deltaDays === 0) return tasks;
  return tasks.map((task) => {
    if (task.id !== id || task.kind !== 'long') return task;
    return {
      ...task,
      start: addDays(task.start, deltaDays),
      end: addDays(task.end, deltaDays),
      steps: task.steps.map((step) => ({ ...step, date: addDays(step.date, deltaDays) })),
    };
  });
}

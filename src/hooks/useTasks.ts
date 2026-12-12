import { useCallback, useEffect, useState } from 'react';
import type { DeadlineTask, Step, Task } from '../types';
import { addDays } from '../lib/dates';
import { makeId } from '../lib/ids';
import { distributeSteps } from '../lib/plan';
import { loadTasks, saveTasks } from '../lib/storage';

export interface TasksApi {
  tasks: Task[];
  addDeadline(title: string, date: string, time?: string): void;
  addLong(title: string, start: string, end: string, stepTitles: string[]): void;
  updateDeadline(id: string, title: string, date: string, time?: string): void;
  updateLong(id: string, title: string, start: string, end: string, stepTitles: string[]): void;
  deleteTask(id: string): void;
  toggleDeadline(id: string): void;
  toggleStep(taskId: string, stepId: string): void;
  moveDeadline(id: string, date: string): void;
  moveStep(taskId: string, stepId: string, date: string): void;
  shiftLong(id: string, deltaDays: number): void;
}

const buildSteps = (start: string, end: string, title: string, stepTitles: string[]): Step[] => {
  const planned =
    stepTitles.length > 0
      ? distributeSteps(start, end, stepTitles)
      : distributeSteps(start, end, [`Finish ${title}`]);
  return planned.map((item) => ({ id: makeId(), title: item.title, date: item.date, done: false }));
};

export function useTasks(): TasksApi {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const addDeadline = useCallback((title: string, date: string, time?: string) => {
    const task: DeadlineTask = {
      id: makeId(),
      kind: 'deadline',
      title,
      date,
      ...(time ? { time } : {}),
      done: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [...prev, task]);
  }, []);

  const addLong = useCallback((title: string, start: string, end: string, stepTitles: string[]) => {
    const task: Task = {
      id: makeId(),
      kind: 'long',
      title,
      start,
      end,
      steps: buildSteps(start, end, title, stepTitles),
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [...prev, task]);
  }, []);

  const updateDeadline = useCallback((id: string, title: string, date: string, time?: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id || task.kind !== 'deadline') return task;
        const next: DeadlineTask = { ...task, title, date };
        if (time) next.time = time;
        else delete next.time;
        return next;
      }),
    );
  }, []);

  const updateLong = useCallback(
    (id: string, title: string, start: string, end: string, stepTitles: string[]) => {
      setTasks((prev) =>
        prev.map((task) => {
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
        }),
      );
    },
    [],
  );

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  const toggleDeadline = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id && task.kind === 'deadline' ? { ...task, done: !task.done } : task,
      ),
    );
  }, []);

  const toggleStep = useCallback((taskId: string, stepId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId || task.kind !== 'long') return task;
        return {
          ...task,
          steps: task.steps.map((step) =>
            step.id === stepId ? { ...step, done: !step.done } : step,
          ),
        };
      }),
    );
  }, []);

  const moveDeadline = useCallback((id: string, date: string) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id && task.kind === 'deadline' ? { ...task, date } : task)),
    );
  }, []);

  const moveStep = useCallback((taskId: string, stepId: string, date: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId || task.kind !== 'long') return task;
        return {
          ...task,
          steps: task.steps.map((step) => (step.id === stepId ? { ...step, date } : step)),
        };
      }),
    );
  }, []);

  const shiftLong = useCallback((id: string, deltaDays: number) => {
    if (deltaDays === 0) return;
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id || task.kind !== 'long') return task;
        return {
          ...task,
          start: addDays(task.start, deltaDays),
          end: addDays(task.end, deltaDays),
          steps: task.steps.map((step) => ({ ...step, date: addDays(step.date, deltaDays) })),
        };
      }),
    );
  }, []);

  return {
    tasks,
    addDeadline,
    addLong,
    updateDeadline,
    updateLong,
    deleteTask,
    toggleDeadline,
    toggleStep,
    moveDeadline,
    moveStep,
    shiftLong,
  };
}

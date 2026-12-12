import { useCallback, useEffect, useState } from 'react';
import type { Task } from '../types';
import * as ops from '../lib/taskOps';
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

export function useTasks(): TasksApi {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const addDeadline = useCallback((title: string, date: string, time?: string) => {
    setTasks((prev) => ops.addDeadlineTask(prev, title, date, time));
  }, []);

  const addLong = useCallback(
    (title: string, start: string, end: string, stepTitles: string[]) => {
      setTasks((prev) => ops.addLongTask(prev, title, start, end, stepTitles));
    },
    [],
  );

  const updateDeadline = useCallback(
    (id: string, title: string, date: string, time?: string) => {
      setTasks((prev) => ops.updateDeadlineTask(prev, id, title, date, time));
    },
    [],
  );

  const updateLong = useCallback(
    (id: string, title: string, start: string, end: string, stepTitles: string[]) => {
      setTasks((prev) => ops.updateLongTask(prev, id, title, start, end, stepTitles));
    },
    [],
  );

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => ops.deleteTaskById(prev, id));
  }, []);

  const toggleDeadline = useCallback((id: string) => {
    setTasks((prev) => ops.toggleDeadlineById(prev, id));
  }, []);

  const toggleStep = useCallback((taskId: string, stepId: string) => {
    setTasks((prev) => ops.toggleStepById(prev, taskId, stepId));
  }, []);

  const moveDeadline = useCallback((id: string, date: string) => {
    setTasks((prev) => ops.moveDeadlineById(prev, id, date));
  }, []);

  const moveStep = useCallback((taskId: string, stepId: string, date: string) => {
    setTasks((prev) => ops.moveStepById(prev, taskId, stepId, date));
  }, []);

  const shiftLong = useCallback((id: string, deltaDays: number) => {
    setTasks((prev) => ops.shiftLongById(prev, id, deltaDays));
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

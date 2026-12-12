import { useCallback, useEffect, useRef, useState } from 'react';
import type { Task } from '../types';
import { CloudError, cloudStore } from '../lib/cloudStore';
import * as ops from '../lib/taskOps';
import type { TasksApi } from './useTasks';

export type CloudStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SyncState = 'idle' | 'saving' | 'error';

export interface CloudTasksApi extends TasksApi {
  status: CloudStatus;
  syncState: SyncState;
  error: string | null;
  live: boolean;
  reload(): void;
  retrySave(): void;
  importTasks(tasks: Task[]): Promise<void>;
}

/**
 * Cloud task state for one signed-in user. The full Task[] document is saved
 * after each mutation, realtime events trigger a debounced reload, and a
 * failed save keeps the in-memory state with an explicit sync error.
 */
export function useCloudTasks(userId: string | null): CloudTasksApi {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<CloudStatus>('idle');
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const tasksRef = useRef<Task[]>([]);
  const aliveRef = useRef(true);
  const userRef = useRef<string | null>(null);
  const savingRef = useRef(0);
  const pendingReloadRef = useRef(false);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const setTasksBoth = useCallback((next: Task[]) => {
    tasksRef.current = next;
    setTasks(next);
  }, []);

  const load = useCallback(
    async (initial: boolean) => {
      if (!userId || !cloudStore) return;
      if (initial) setStatus('loading');
      try {
        const next = await cloudStore.load(userId);
        if (!aliveRef.current || userRef.current !== userId) return;
        setTasksBoth(next);
        setStatus('ready');
        setError(null);
      } catch (err) {
        if (!aliveRef.current || userRef.current !== userId) return;
        const schemaError = err instanceof CloudError && err.code === 'schema';
        setError(
          schemaError
            ? 'Stored plans are unreadable. Sign out and try again.'
            : 'We couldn’t load your plans. Check your connection and retry.',
        );
        setStatus('error');
      }
    },
    [userId, setTasksBoth],
  );

  const scheduleReload = useCallback(() => {
    if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = setTimeout(() => {
      reloadTimerRef.current = null;
      if (savingRef.current > 0) {
        pendingReloadRef.current = true;
        return;
      }
      void load(false);
    }, 150);
  }, [load]);

  useEffect(() => {
    aliveRef.current = true;
    userRef.current = userId;
    setTasksBoth([]);
    setStatus(userId ? 'loading' : 'idle');
    setSyncState('idle');
    setError(null);
    setLive(false);

    if (!userId || !cloudStore) {
      return () => {
        aliveRef.current = false;
      };
    }

    void load(true);
    const unsubscribe = cloudStore.subscribe(userId, scheduleReload, (channelStatus) => {
      setLive(channelStatus === 'SUBSCRIBED');
    });

    return () => {
      aliveRef.current = false;
      unsubscribe();
      if (reloadTimerRef.current) {
        clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = null;
      }
    };
  }, [userId, load, scheduleReload, setTasksBoth]);

  const persist = useCallback(
    (next: Task[]) => {
      const store = cloudStore;
      if (!userId || !store) return;
      savingRef.current += 1;
      setSyncState('saving');
      saveQueueRef.current = saveQueueRef.current.then(async () => {
        try {
          await store.save(userId, next);
          if (!aliveRef.current || userRef.current !== userId) return;
          if (savingRef.current <= 1) {
            setSyncState('idle');
            setError(null);
            if (pendingReloadRef.current) {
              pendingReloadRef.current = false;
              void load(false);
            }
          }
        } catch {
          if (aliveRef.current && userRef.current === userId) {
            setSyncState('error');
            setError('Your latest changes are only in this tab. Retry to save them.');
          }
        } finally {
          savingRef.current -= 1;
        }
      });
    },
    [userId, load],
  );

  const mutate = useCallback(
    (apply: (current: Task[]) => Task[]) => {
      const next = apply(tasksRef.current);
      setTasksBoth(next);
      persist(next);
    },
    [persist, setTasksBoth],
  );

  const reload = useCallback(() => {
    void load(true);
  }, [load]);

  const retrySave = useCallback(() => {
    persist(tasksRef.current);
  }, [persist]);

  const importTasks = useCallback(
    async (guestTasks: Task[]) => {
      if (!userId || !cloudStore) throw new Error('Cloud sync is not configured.');
      setTasksBoth(guestTasks);
      await cloudStore.save(userId, guestTasks);
      setStatus('ready');
      setSyncState('idle');
      setError(null);
    },
    [userId, setTasksBoth],
  );

  const addDeadline = useCallback(
    (title: string, date: string, time?: string) =>
      mutate((current) => ops.addDeadlineTask(current, title, date, time)),
    [mutate],
  );

  const addLong = useCallback(
    (title: string, start: string, end: string, stepTitles: string[]) =>
      mutate((current) => ops.addLongTask(current, title, start, end, stepTitles)),
    [mutate],
  );

  const updateDeadline = useCallback(
    (id: string, title: string, date: string, time?: string) =>
      mutate((current) => ops.updateDeadlineTask(current, id, title, date, time)),
    [mutate],
  );

  const updateLong = useCallback(
    (id: string, title: string, start: string, end: string, stepTitles: string[]) =>
      mutate((current) => ops.updateLongTask(current, id, title, start, end, stepTitles)),
    [mutate],
  );

  const deleteTask = useCallback(
    (id: string) => mutate((current) => ops.deleteTaskById(current, id)),
    [mutate],
  );

  const toggleDeadline = useCallback(
    (id: string) => mutate((current) => ops.toggleDeadlineById(current, id)),
    [mutate],
  );

  const toggleStep = useCallback(
    (taskId: string, stepId: string) =>
      mutate((current) => ops.toggleStepById(current, taskId, stepId)),
    [mutate],
  );

  const moveDeadline = useCallback(
    (id: string, date: string) => mutate((current) => ops.moveDeadlineById(current, id, date)),
    [mutate],
  );

  const moveStep = useCallback(
    (taskId: string, stepId: string, date: string) =>
      mutate((current) => ops.moveStepById(current, taskId, stepId, date)),
    [mutate],
  );

  const shiftLong = useCallback(
    (id: string, deltaDays: number) => mutate((current) => ops.shiftLongById(current, id, deltaDays)),
    [mutate],
  );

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
    status,
    syncState,
    error,
    live,
    reload,
    retrySave,
    importTasks,
  };
}

export interface Step {
  id: string;
  title: string;
  date: string;
  done: boolean;
}

export interface DeadlineTask {
  id: string;
  kind: 'deadline';
  title: string;
  date: string;
  /** Optional local time `HH:MM`; absent means an all-day task. */
  time?: string;
  done: boolean;
  createdAt: string;
}

export interface LongTask {
  id: string;
  kind: 'long';
  title: string;
  start: string;
  end: string;
  steps: Step[];
  createdAt: string;
}

export type Task = DeadlineTask | LongTask;

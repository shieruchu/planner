import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DayPanel } from './components/DayPanel';
import { DayScreen } from './components/DayScreen';
import { Header } from './components/Header';
import { ImportDialog } from './components/ImportDialog';
import { MonthGrid } from './components/MonthGrid';
import { TaskModal } from './components/TaskModal';
import type { TaskDraft } from './components/TaskModal';
import { useAuth } from './hooks/useAuth';
import { useCloudTasks } from './hooks/useCloudTasks';
import { useDayExtras } from './hooks/useDayExtras';
import { useMonthHolidays } from './hooks/useMonthHolidays';
import { useTasks } from './hooks/useTasks';
import { addMonths, isSameMonth, startOfMonth, todayIso } from './lib/dates';
import {
  EMPTY_DAY,
  buildDayIndex,
  collectOverdue,
  collectOverdueDays,
  dayLoad,
  tasksForDay,
} from './lib/plan';
import type { Task } from './types';

interface ConfirmState {
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  action(): void;
}

const importedKey = (userId: string) => `planner:imported:${userId}`;

export default function App() {
  const guest = useTasks();
  const auth = useAuth();
  const cloud = useCloudTasks(auth.user?.id ?? null);
  const active = auth.user ? cloud : guest;

  const {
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
  } = active;

  const today = todayIso();
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(today));
  const [selectedDay, setSelectedDay] = useState(today);
  const [editor, setEditor] = useState<{ task: Task | null } | null>(null);
  const [showDay, setShowDay] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  const dayIndex = useMemo(() => buildDayIndex(tasks), [tasks]);
  const overdueDays = useMemo(() => collectOverdueDays(tasks, today), [tasks, today]);
  const snapshot = useMemo(() => tasksForDay(tasks, selectedDay), [tasks, selectedDay]);

  const entry = dayIndex.get(selectedDay) ?? EMPTY_DAY;
  const load = useMemo(() => dayLoad(entry), [entry]);
  // Внешний контекст дня (праздник и погода) — только на показ, в задачи не попадает.
  const dayExtras = useDayExtras(selectedDay);
  // Праздники видимых дней сетки — подпись к ячейке, а не задача: не хранится и не таскается.
  const monthHolidays = useMonthHolidays(viewMonth);
  // Просрочка — от сегодняшнего дня (PRD §7), а не от выбранного: иначе шаги только что
  // созданной длинной задачи подписаны OVERDUE на дне её дедлайна.
  const overdue = useMemo(() => collectOverdue(tasks, today), [tasks, today]);

  useEffect(() => {
    if (auth.user) setAuthOpen(false);
  }, [auth.user]);

  useEffect(() => {
    setImportOpen(false);
    setImportError(null);
  }, [auth.user?.id]);

  useEffect(() => {
    if (!auth.user || cloud.status !== 'ready') return;
    if (cloud.tasks.length > 0 || guest.tasks.length === 0) return;
    let imported = false;
    try {
      imported = Boolean(window.localStorage.getItem(importedKey(auth.user.id)));
    } catch {
      imported = true;
    }
    if (!imported) setImportOpen(true);
  }, [auth.user, cloud.status, cloud.tasks.length, guest.tasks.length]);

  const revealPanel = useCallback(() => {
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const selectDay = (day: string) => {
    setSelectedDay(day);
    setViewMonth(startOfMonth(day));
    revealPanel();
  };

  const changeMonth = (delta: number) => {
    const nextMonth = startOfMonth(addMonths(viewMonth, delta));
    setViewMonth(nextMonth);
    if (!isSameMonth(selectedDay, nextMonth)) {
      setSelectedDay(isSameMonth(today, nextMonth) ? today : nextMonth);
    }
  };

  const goToday = () => {
    setViewMonth(startOfMonth(today));
    setSelectedDay(today);
    revealPanel();
  };

  const markImported = useCallback((userId: string) => {
    try {
      window.localStorage.setItem(importedKey(userId), '1');
    } catch {
      // Ignore storage failures: the dialog simply stays hidden for this session.
    }
  }, []);

  const handleBringTasks = useCallback(async () => {
    if (!auth.user) return;
    setImportBusy(true);
    setImportError(null);
    try {
      await cloud.importTasks(guest.tasks);
      markImported(auth.user.id);
      setImportOpen(false);
    } catch {
      setImportError('Couldn’t copy your plans. Your local tasks are safe. Try again.');
    } finally {
      setImportBusy(false);
    }
  }, [auth.user, cloud, guest.tasks, markImported]);

  const handleStartFresh = useCallback(() => {
    if (auth.user) markImported(auth.user.id);
    setImportOpen(false);
    setImportError(null);
  }, [auth.user, markImported]);

  const handleSubmit = (draft: TaskDraft) => {
    const editing = editor?.task ?? null;
    // Новая длинная задача создаётся от сегодняшнего дня до выбранного, поэтому после
    // сохранения остаёмся на дне дедлайна; правка по-прежнему ведёт к дню старта.
    const anchor =
      draft.kind === 'deadline' ? draft.date : editing ? draft.start : draft.end;

    if (editing) {
      if (editing.kind === 'deadline' && draft.kind === 'deadline') {
        updateDeadline(editing.id, draft.title, draft.date, draft.time);
      } else if (editing.kind === 'long' && draft.kind === 'long') {
        updateLong(editing.id, draft.title, draft.start, draft.end, draft.steps);
      }
    } else if (draft.kind === 'deadline') {
      addDeadline(draft.title, draft.date, draft.time);
    } else {
      addLong(draft.title, draft.start, draft.end, draft.steps);
    }

    setEditor(null);
    setViewMonth(startOfMonth(anchor));
    setSelectedDay(anchor);
    revealPanel();
  };

  const handleDelete = (task: Task) => {
    setConfirm({
      title: `Delete "${task.title}"?`,
      description: 'The task and all its steps will be removed.',
      confirmLabel: 'Delete',
      destructive: true,
      action: () => deleteTask(task.id),
    });
  };

  const openAuth = useCallback(() => {
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    requestAnimationFrame(() => {
      footerRef.current?.querySelector<HTMLElement>('button')?.focus();
    });
  }, []);

  const handleSignOut = useCallback(async () => {
    setSignOutOpen(false);
    try {
      await auth.signOut();
    } catch {
      // useAuth keeps the session and exposes a readable error in the footer screen.
    }
    requestAnimationFrame(() => {
      footerRef.current?.querySelector<HTMLElement>('button')?.focus();
    });
  }, [auth]);

  const syncNotice =
    cloud.syncState === 'saving'
      ? 'Saving…'
      : cloud.status === 'ready' && !cloud.live
        ? 'Live updates paused'
        : null;

  return (
    <>
      <div className="app" inert={authOpen || importOpen ? true : undefined}>
        <Header onAdd={() => setEditor({ task: null })} />

        <MonthGrid
          month={viewMonth}
          today={today}
          selectedDay={selectedDay}
          dayIndex={dayIndex}
          overdueDays={overdueDays}
          holidays={monthHolidays}
          tasks={tasks}
          onSelect={selectDay}
          onPrev={() => changeMonth(-1)}
          onNext={() => changeMonth(1)}
          onToday={goToday}
          onMoveDeadline={moveDeadline}
          onMoveStep={moveStep}
          onShiftLong={shiftLong}
        />

        {auth.user && cloud.status === 'error' && (
          <Card className="gap-2 rounded-[24px] border-border bg-card px-4 py-3 shadow-none">
            <p className="text-sm font-semibold">We couldn’t load your plans.</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Check your connection and try again. Your local guest plans are still on this
              device.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={cloud.reload}
                className="h-11 rounded-full border-border bg-card px-4 text-sm font-semibold shadow-none"
              >
                Retry
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSignOutOpen(true)}
                className="h-11 rounded-full px-3 text-sm font-semibold text-muted-foreground shadow-none"
              >
                Sign out
              </Button>
            </div>
          </Card>
        )}

        <DayPanel
          panelRef={panelRef}
          day={selectedDay}
          today={today}
          entry={entry}
          load={load}
          overdue={overdue}
          extras={dayExtras}
          onOpenDay={() => setShowDay(true)}
          onToggleDeadline={toggleDeadline}
          onToggleStep={toggleStep}
          onEdit={(task) => setEditor({ task })}
          onDelete={handleDelete}
        />

        <footer className="app-footer" ref={footerRef}>
          {auth.status === 'loading' ? (
            <span className="text-xs text-muted-foreground">Connecting…</span>
          ) : auth.user ? (
            <>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <span className="rounded-full border border-border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em]">
                  Cloud
                </span>
                <span className="min-w-0 max-w-[190px] truncate" title={auth.user.email}>
                  {auth.user.email}
                </span>
              </span>
              <Button
                type="button"
                variant="link"
                onClick={() => setSignOutOpen(true)}
                className="h-11 text-xs text-muted-foreground"
              >
                Sign out
              </Button>
              {syncNotice && (
                <span className="text-[11px] text-muted-foreground" aria-live="polite">
                  {syncNotice}
                </span>
              )}
              {cloud.syncState === 'error' && (
                <Button
                  type="button"
                  variant="link"
                  onClick={cloud.retrySave}
                  className="h-11 text-xs text-destructive"
                >
                  Sync error · Retry
                </Button>
              )}
            </>
          ) : auth.configured ? (
            <Button type="button" variant="link" onClick={openAuth} className="h-11 text-xs">
              Sign in
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">Local planner</span>
          )}
        </footer>

        {auth.status === 'guest' && auth.error && !authOpen && (
          <p className="px-1 text-center text-[11px] text-destructive" role="status">
            {auth.error}
          </p>
        )}

        {showDay && (
          <DayScreen
            day={selectedDay}
            today={today}
            load={load}
            deadlines={snapshot.deadlines}
            longs={snapshot.longs}
            extras={dayExtras}
            onClose={() => setShowDay(false)}
            onAdd={() => setEditor({ task: null })}
            onToggleDeadline={toggleDeadline}
            onToggleStep={toggleStep}
            onEdit={(task) => setEditor({ task })}
            onDelete={handleDelete}
          />
        )}

        {editor && (
          <TaskModal
            task={editor.task}
            defaultDate={selectedDay}
            onClose={() => setEditor(null)}
            onSubmit={handleSubmit}
          />
        )}

        <ConfirmDialog
          open={confirm !== null}
          title={confirm?.title ?? ''}
          description={confirm?.description}
          confirmLabel={confirm?.confirmLabel ?? 'Confirm'}
          destructive={confirm?.destructive}
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          onConfirm={() => {
            confirm?.action();
            setConfirm(null);
          }}
        />

        <ConfirmDialog
          open={signOutOpen}
          title="Sign out?"
          description="Sign out of your account? Your plans stay in the cloud; this device returns to its local guest plans."
          confirmLabel="Sign out"
          onOpenChange={(open) => {
            if (!open) setSignOutOpen(false);
          }}
          onConfirm={() => {
            void handleSignOut();
          }}
        />

        <ImportDialog
          open={importOpen}
          count={guest.tasks.length}
          busy={importBusy}
          error={importError}
          onBring={() => void handleBringTasks()}
          onStartFresh={handleStartFresh}
        />
      </div>

      {authOpen && (
        <AuthScreen
          configured={auth.configured}
          error={auth.error}
          onClose={closeAuth}
          onGoogle={() => void auth.signInWithGoogle()}
          onEmail={auth.signInWithEmail}
        />
      )}
    </>
  );
}

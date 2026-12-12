import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DayPanel } from './components/DayPanel';
import { DayScreen } from './components/DayScreen';
import { Header } from './components/Header';
import { MonthGrid } from './components/MonthGrid';
import { TaskModal } from './components/TaskModal';
import type { TaskDraft } from './components/TaskModal';
import { useMockAuth } from './hooks/useMockAuth';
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

export default function App() {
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
  } = useTasks();
  const { user: mockUser, signIn: mockSignIn, signOut: mockSignOut } = useMockAuth();

  const today = todayIso();
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(today));
  const [selectedDay, setSelectedDay] = useState(today);
  const [editor, setEditor] = useState<{ task: Task | null } | null>(null);
  const [showDay, setShowDay] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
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

  const handleSignOut = useCallback(() => {
    mockSignOut();
    setSignOutOpen(false);
    requestAnimationFrame(() => {
      footerRef.current?.querySelector<HTMLElement>('button')?.focus();
    });
  }, [mockSignOut]);

  return (
    <>
      <div className="app" inert={authOpen ? true : undefined}>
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
          {mockUser ? (
            <>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <span className="rounded-full border border-border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em]">
                  Mock
                </span>
                <span className="min-w-0 max-w-[190px] truncate" title={mockUser.email}>
                  {mockUser.email}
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
            </>
          ) : (
            <Button type="button" variant="link" onClick={openAuth} className="h-11 text-xs">
              Demo sign in
            </Button>
          )}
        </footer>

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
          description="Sign out of the mock account? Your tasks stay on this device."
          confirmLabel="Sign out"
          onOpenChange={(open) => {
            if (!open) setSignOutOpen(false);
          }}
          onConfirm={handleSignOut}
        />
      </div>

      {authOpen && <AuthScreen onClose={closeAuth} onSignIn={mockSignIn} />}
    </>
  );
}

import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dateFromPoint, pointerFromEvent, type DragPayload } from '@/lib/drag';
import { diffDays, monthName, monthWeeks, yearLabel } from '@/lib/dates';
import { taskColor } from '@/lib/palette';
import type { DayEntry } from '@/lib/plan';
import { buildWeekBands, isTaskComplete } from '@/lib/plan';
import type { Task } from '@/types';
import { DayCell } from './DayCell';
import { TaskBand } from './TaskBand';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface ActiveDrag {
  payload: DragPayload;
  title: string;
  fill?: string;
  ink?: string;
  deadline?: boolean;
}

interface MonthGridProps {
  month: string;
  today: string;
  selectedDay: string;
  dayIndex: Map<string, DayEntry>;
  overdueDays: Set<string>;
  holidays: ReadonlyMap<string, string>;
  tasks: Task[];
  onSelect(day: string): void;
  onPrev(): void;
  onNext(): void;
  onToday(): void;
  onMoveDeadline(taskId: string, date: string): void;
  onMoveStep(taskId: string, stepId: string, date: string): void;
  onShiftLong(taskId: string, deltaDays: number): void;
}

export function MonthGrid({
  month,
  today,
  selectedDay,
  dayIndex,
  overdueDays,
  holidays,
  tasks,
  onSelect,
  onPrev,
  onNext,
  onToday,
  onMoveDeadline,
  onMoveStep,
  onShiftLong,
}: MonthGridProps) {
  const weeks = monthWeeks(month);
  const [active, setActive] = useState<ActiveDrag | null>(null);
  const [dropDate, setDropDate] = useState<string | null>(null);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [grabDate, setGrabDate] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 380, tolerance: 8 } }),
  );

  const applyDrop = (payload: DragPayload | undefined, fromDate: string | null, date: string | null) => {
    if (!payload || !date) return;
    if (payload.kind === 'deadline') {
      if (date !== payload.date) onMoveDeadline(payload.taskId, date);
      return;
    }
    if (payload.kind === 'step') {
      const clamped = date < payload.min ? payload.min : date > payload.max ? payload.max : date;
      if (clamped !== payload.date) onMoveStep(payload.taskId, payload.stepId, clamped);
      return;
    }
    if (!fromDate) return;
    const delta = diffDays(fromDate, date);
    if (delta !== 0) onShiftLong(payload.taskId, delta);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as ActiveDrag | undefined;
    if (!data?.payload) return;
    const point = pointerFromEvent(event.activatorEvent);
    setStartPoint(point);
    const grab = point ? dateFromPoint(point.x, point.y) : null;
    setGrabDate(grab);
    setDropDate(grab);
    setActive(data);
  };

  const handleDragMove = (event: DragMoveEvent) => {
    if (!startPoint) return;
    const date = dateFromPoint(startPoint.x + event.delta.x, startPoint.y + event.delta.y);
    if (date) setDropDate(date);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const data = event.active.data.current as ActiveDrag | undefined;
    const point = startPoint
      ? { x: startPoint.x + event.delta.x, y: startPoint.y + event.delta.y }
      : null;
    const date =
      (point ? dateFromPoint(point.x, point.y) : null) ??
      (typeof event.over?.id === 'string' ? event.over.id : null);
    applyDrop(data?.payload, grabDate, date);
    setActive(null);
    setDropDate(null);
    setStartPoint(null);
    setGrabDate(null);
  };

  const handleDragCancel = () => {
    setActive(null);
    setDropDate(null);
    setStartPoint(null);
    setGrabDate(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <section className="calendar" aria-label="Month">
        <div className="flex items-baseline gap-2 px-1">
          <h1 className="font-display text-[42px] font-medium leading-none tracking-[-0.02em]">
            {monthName(month)}
          </h1>
          <span className="font-display text-[42px] font-normal leading-none tracking-[-0.01em] text-[#B27B7A]">
            {yearLabel(month)}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onToday}
            className="h-11 rounded-full border-border bg-card px-4 text-sm font-semibold shadow-none"
          >
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={onPrev}
            className="h-11 w-11 rounded-full border-border bg-card shadow-none"
          >
            <ChevronLeft size={18} strokeWidth={1.8} />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={onNext}
            className="h-11 w-11 rounded-full border-border bg-card shadow-none"
          >
            <ChevronRight size={18} strokeWidth={1.8} />
          </Button>
        </div>

        <div className="weekdays mt-3">
          {WEEKDAYS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>

        <div className="weeks">
          {weeks.map((week) => {
            const bands = buildWeekBands(week, tasks);
            return (
              <div className="week" key={week[0]}>
                <div className={bands.length > 0 ? 'lanes' : 'lanes lanes--empty'}>
                  {bands.map((band) => {
                    const color = taskColor(band.task.title);
                    return (
                      <div className="lane" key={band.task.id}>
                        <TaskBand
                          task={band.task}
                          className={[
                            'band',
                            isTaskComplete(band.task) ? 'band--done' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          style={{
                            left: `${(band.startIndex / 7) * 100}%`,
                            width: `${((band.endIndex - band.startIndex + 1) / 7) * 100}%`,
                            background: color.fill,
                            color: color.ink,
                            borderTopLeftRadius: band.continuesLeft ? 0 : 3,
                            borderBottomLeftRadius: band.continuesLeft ? 0 : 3,
                            borderTopRightRadius: band.continuesRight ? 0 : 3,
                            borderBottomRightRadius: band.continuesRight ? 0 : 3,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="cells">
                  {week.map((day) => (
                    <DayCell
                      key={day}
                      day={day}
                      entry={dayIndex.get(day)}
                      isToday={day === today}
                      isSelected={day === selectedDay}
                      isOutside={!month.startsWith(day.slice(0, 7))}
                      hasOverdue={overdueDays.has(day)}
                      holiday={holidays.get(day)}
                      isDropTarget={dropDate === day}
                      onSelect={onSelect}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <DragOverlay dropAnimation={null}>
        {active ? (
          <span
            className={[
              'chip',
              'drag-chip',
              active.deadline ? 'chip--deadline' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={active.fill ? { background: active.fill, color: active.ink } : undefined}
          >
            {active.title}
          </span>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

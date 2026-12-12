import { Progress as ProgressBar } from '@/components/ui/progress';

interface ProgressProps {
  done: number;
  total: number;
}

export function Progress({ done, total }: ProgressProps) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <span className="inline-flex items-center gap-2" title={`${done} of ${total} steps done`}>
      <ProgressBar value={percent} className="h-1 w-11 bg-border" />
      <span className="text-[11px] tabular-nums text-muted-foreground">
        {done}/{total}
      </span>
    </span>
  );
}

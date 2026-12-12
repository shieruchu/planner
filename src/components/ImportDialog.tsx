import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ImportDialogProps {
  open: boolean;
  count: number;
  busy: boolean;
  error: string | null;
  onBring(): void;
  onStartFresh(): void;
}

export function ImportDialog({
  open,
  count,
  busy,
  error,
  onBring,
  onStartFresh,
}: ImportDialogProps) {
  const tasksLabel = `${count} ${count === 1 ? 'task' : 'tasks'}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onStartFresh();
      }}
    >
      <DialogContent className="bottom-0 left-0 right-0 top-auto w-full max-w-[560px] translate-x-0 translate-y-0 gap-3 rounded-b-none rounded-t-[28px] border-border bg-card p-5 pb-[calc(16px+env(safe-area-inset-bottom))] sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:max-w-[420px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[24px]">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle className="text-lg font-semibold text-foreground">
            Bring your local plans?
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
            You have {tasksLabel} saved on this device. Copy {count === 1 ? 'it' : 'them'} into
            your account? Your local copy stays here.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-[13px] text-destructive">{error}</p>}

        <DialogFooter className="flex-row justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onStartFresh}
            className="h-11 rounded-full border-border bg-card px-4 text-sm font-semibold shadow-none"
          >
            Start fresh
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={onBring}
            className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-none hover:bg-[#7E414B]"
          >
            {busy ? 'Copying…' : 'Bring my tasks'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

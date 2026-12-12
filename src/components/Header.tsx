import { Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onAdd(): void;
}

export function Header({ onAdd }: HeaderProps) {
  return (
    <header className="flex items-center gap-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-accent text-primary">
        <Sparkles size={20} strokeWidth={1.6} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">The Planner Book</p>
        <p className="mt-1 truncate font-display text-xl leading-tight tracking-[-0.01em]">
          little plans, lovely days
        </p>
      </div>
      <Button
        type="button"
        size="icon"
        aria-label="Add task"
        onClick={onAdd}
        className="h-[52px] w-[52px] shrink-0 rounded-full bg-primary text-primary-foreground shadow-none hover:bg-[#7E414B]"
      >
        <Plus size={22} strokeWidth={2} />
      </Button>
    </header>
  );
}

import type { ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';

export function TaskList({ children }: { children: ReactNode }) {
  return (
    <ul className="flex flex-col">
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </ul>
  );
}

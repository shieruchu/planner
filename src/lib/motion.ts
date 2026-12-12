import { useReducedMotion } from 'motion/react';

/** Enter/exit preset for task chips and rows. Respects prefers-reduced-motion. */
export function useEnterExit() {
  const reduced = useReducedMotion();
  if (reduced) {
    return {
      initial: false as const,
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0 },
    };
  }
  return {
    initial: { opacity: 0, scale: 0.92 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.92 },
    transition: { duration: 0.18, ease: 'easeOut' as const },
  };
}

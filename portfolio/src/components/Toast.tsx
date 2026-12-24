import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] glass-panel-strong rounded-full px-5 py-2.5 flex items-center gap-2.5 text-sm font-medium text-textc border border-borderc shadow-glow-sm"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent/20 text-accent">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

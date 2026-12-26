import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, X } from 'lucide-react';

interface ConfirmResetDialogProps {
  open: boolean;
  modifiedCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmResetDialog({
  open,
  modifiedCount,
  onCancel,
  onConfirm,
}: ConfirmResetDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070c]/80 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onCancel}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            aria-describedby="reset-dialog-description"
            className="panel-surface relative w-full max-w-md rounded-xl p-5"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ff5f6d]/35 bg-[#ff5f6d]/12 text-[#ff838d]">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="reset-dialog-title"
                    className="text-base font-semibold tracking-tight text-[#e6eef7]"
                  >
                    Reset demo data?
                  </h2>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#9db0c7]">
                    Local session action
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close reset confirmation dialog"
                className="rounded-md p-1 text-[#9db0c7] transition hover:bg-[#1e2c40] hover:text-[#e6eef7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p
              id="reset-dialog-description"
              className="mt-4 text-sm leading-relaxed text-[#b7c8db]"
            >
              {modifiedCount > 0 ? (
                <>
                  This will discard{' '}
                  <strong className="font-semibold text-[#e6eef7]">
                    {modifiedCount} local status {modifiedCount === 1 ? 'change' : 'changes'}
                  </strong>{' '}
                  saved in this browser and restore all fictional AWS security events to their
                  original demo statuses and default filters.
                </>
              ) : (
                <>
                  This will clear locally saved demo preferences and restore all fictional AWS
                  security events, filters, and selection to their original defaults.
                </>
              )}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                ref={cancelRef}
                type="button"
                onClick={onCancel}
                className="rounded-lg border border-[#94b3d1]/22 bg-[#111a28] px-3.5 py-2 text-xs font-medium text-[#d2dfee] transition hover:border-[#94b3d1]/40 hover:bg-[#1a273b]"
              >
                Keep changes
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="rounded-lg border border-[#ff5f6d]/50 bg-[#ff5f6d]/20 px-3.5 py-2 text-xs font-semibold text-[#ffd1d5] transition hover:bg-[#ff5f6d]/32"
              >
                Discard &amp; Reset
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

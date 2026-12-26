import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string[]; label: string }> = [
  { keys: ['Ctrl / ⌘', 'K'], label: 'Open quick search & command palette' },
  { keys: ['/'], label: 'Focus incident queue search input' },
  { keys: ['↓', 'J'], label: 'Select next alert in filtered queue' },
  { keys: ['↑', 'K'], label: 'Select previous alert in filtered queue' },
  { keys: ['1', '2', '3'], label: 'Switch selected alert to New / Investigating / Resolved' },
  { keys: ['G'], label: 'Toggle 3D Constellation / 2D Signal Map (when WebGL is available)' },
  { keys: ['?'], label: 'Show or hide keyboard shortcuts' },
  { keys: ['Esc'], label: 'Close dialogs or clear focused constellation node' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070c]/80 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            className="panel-surface w-full max-w-md rounded-xl p-5"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#94b3d1]/14 pb-3">
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-[#38e0f2]" aria-hidden="true" />
                <h2 id="shortcuts-title" className="text-sm font-semibold text-[#e6eef7]">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close keyboard shortcuts"
                className="rounded-md p-1 text-[#9db0c7] transition hover:bg-[#1e2c40] hover:text-[#e6eef7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-3 divide-y divide-[#94b3d1]/10">
              {SHORTCUTS.map((shortcut) => (
                <li
                  key={shortcut.label}
                  className="flex items-center justify-between gap-4 py-2.5 text-xs"
                >
                  <span className="text-[#c5d4e6]">{shortcut.label}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    {shortcut.keys.map((key) => (
                      <kbd
                        key={key}
                        className="rounded border border-[#94b3d1]/25 bg-[#090f18] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#7eeaf7]"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 font-mono text-[10px] text-[#859bb5]">
              Shortcuts ignore keystrokes while typing inside search or form controls.
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

'use client';
import { useRef, useState, type ReactNode } from 'react';

/**
 * Phones only: a Log button above the tab bar that opens a bottom sheet. A native modal dialog,
 * so focus is trapped, Escape closes it and the page behind is inert. Its content mounts only
 * while open, so form ids never clash with the inline form on wider screens.
 */
export function LogSheet({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        aria-haspopup="dialog"
        className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 inline-flex h-12 items-center gap-2 rounded-full bg-signature px-5 font-semibold text-on-primary shadow-lg active:translate-y-px"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
          <path d="M8 3v10M3 8h10" />
        </svg>
        Log
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="log-sheet-h"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close(); // a tap on the backdrop
        }}
        className="m-0 mt-auto w-full max-w-none rounded-t-[20px] border-t border-rule-strong/50 bg-surface p-0 text-ink backdrop:bg-black/60"
      >
        {open && (
          <div className="px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-rule-strong" aria-hidden />
            <div className="mb-4 flex items-center justify-between">
              <h2 id="log-sheet-h" className="display text-xl">
                Log for today
              </h2>
              <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg px-3 py-1.5 text-sm font-medium text-teal hover:bg-sunk">
                Done
              </button>
            </div>
            {children}
          </div>
        )}
      </dialog>
    </div>
  );
}

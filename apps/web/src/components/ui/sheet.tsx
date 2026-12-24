'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A form or detail that opens over the page: a bottom sheet on phones, a panel from the right on
 * wider screens. A native modal dialog, so focus is trapped, Escape closes it and the page behind
 * is inert; focus returns to the button that opened it. The content mounts only while open.
 */
export function Sheet({
  title,
  description,
  trigger,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Renders the opening button; call `open` from its click. */
  trigger: (open: () => void) => ReactNode;
  /** Gets `close`, so a form can close the sheet once it has saved. */
  children: (close: () => void) => ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = `sheet-${title.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  const close = () => setOpen(false);

  // The dialog follows `open`; closing it any other way (Escape) reports back through onClose.
  useEffect(() => {
    const d = dialog.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  return (
    <>
      {trigger(() => setOpen(true))}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close(); // a tap on the backdrop
        }}
        className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[20px] border-t border-rule-strong/50 bg-surface p-0 text-ink backdrop:bg-black/60 md:mt-0 md:mr-0 md:ml-auto md:h-dvh md:max-h-dvh md:w-[440px] md:rounded-none md:rounded-l-[20px] md:border-t-0 md:border-l"
      >
        {open && (
          <div className="px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-7 md:pt-7">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-rule-strong md:hidden" aria-hidden />
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id={titleId} className="display text-2xl">
                  {title}
                </h2>
                {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
              </div>
              <button type="button" onClick={close} className="-mr-2 shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-teal hover:bg-sunk">
                Close
              </button>
            </div>
            {children(close)}
          </div>
        )}
      </dialog>
    </>
  );
}

'use client';
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

type Tone = 'good' | 'bad';

export interface ToastAction {
  label: string;
  run: () => void;
}

interface Toast {
  id: number;
  text: string;
  tone: Tone;
  action?: ToastAction | undefined;
  busy?: boolean | undefined;
}

export interface ToastOptions {
  /** A button in the toast, such as Undo or Try again. A toast with one stays until it is used or closed. */
  action?: ToastAction;
}

interface ToastApi {
  push: (text: string, tone?: Tone, options?: ToastOptions) => number;
  update: (id: number, patch: Partial<Omit<Toast, 'id'>>) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
const PLAIN_MS = 6000;

/** Page-level confirmations that survive the component that triggered them (a card that disappears after its action, for example). */
export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const schedule = useCallback(
    (id: number, persistent: boolean) => {
      clearTimeout(timers.current.get(id));
      if (!persistent)
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), PLAIN_MS),
        );
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      push(text, tone = 'good', options) {
        const id = nextId.current++;
        setToasts((t) => [...t.slice(-2), { id, text, tone, action: options?.action }]);
        schedule(id, Boolean(options?.action));
        return id;
      },
      update(id, patch) {
        setToasts((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));
        if ('action' in patch) schedule(id, Boolean(patch.action));
      },
      dismiss,
    }),
    [dismiss, schedule],
  );

  return (
    <ToastContext value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-36 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            aria-busy={t.busy || undefined}
            className={`pointer-events-auto flex max-w-md items-center gap-1 rounded-xl py-1.5 pr-1.5 pl-4 text-sm shadow-lg ${t.tone === 'good' ? 'border border-rule-strong/50 bg-raised text-ink' : 'bg-bad text-on-primary'}`}
          >
            <p className="py-1.5">{t.text}</p>
            {t.action && (
              <button
                type="button"
                disabled={t.busy}
                onClick={t.action.run}
                className={`ml-2 shrink-0 rounded-lg px-3 py-1.5 font-semibold disabled:opacity-60 ${t.tone === 'good' ? 'text-teal hover:bg-sunk' : 'underline underline-offset-4 hover:bg-black/10'}`}
              >
                {t.busy ? `${t.action.label}…` : t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Close"
              className={`grid size-8 shrink-0 place-items-center rounded-lg ${t.tone === 'good' ? 'text-muted hover:bg-sunk hover:text-ink' : 'hover:bg-black/10'}`}
            >
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

/** Shows a message. Returns its id, for `useToastApi().update` and `dismiss`. */
export function useToast() {
  const api = useToastApi();
  return api.push;
}

export function useToastApi() {
  const api = use(ToastContext);
  if (!api) throw new Error('useToast must be used inside <Toaster>');
  return api;
}

'use client';
import { createContext, use, useCallback, useState, type ReactNode } from 'react';

type Tone = 'good' | 'bad';
interface Toast {
  id: number;
  text: string;
  tone: Tone;
}

const ToastContext = createContext<((text: string, tone?: Tone) => void) | null>(null);

/** Page-level confirmations that survive the component that triggered them (a card that disappears after its action, for example). */
export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Tone = 'good') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);
  return (
    <ToastContext value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <p key={t.id} role="status" className={`pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm shadow-lg ${t.tone === 'good' ? 'bg-ink text-on-ink' : 'bg-bad text-white'}`}>
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const push = use(ToastContext);
  if (!push) throw new Error('useToast must be used inside <Toaster>');
  return push;
}

'use client';
import { createContext, use, useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import type { Advice, NavTarget } from '@taper/core';
import { Button, ButtonLink } from '@/components/ui/button';
import { useToastApi } from '@/components/ui/toast';
import { actOnAdvice, dismissAdvice, undoPlanChange } from './actions';
import { EvidenceChart } from './evidence';
import { actCountLabel, displayText, type Evidence } from './today-model';

/**
 * Motion's layout features arrive after the page is interactive. Until then, and for good if the
 * download fails, the list is the same markup and simply reorders without animating.
 */
const loadFeatures = () =>
  import('./motion-features').then((mod) => mod.default).catch(() => new Promise<never>(() => {}));

export interface ReviewItem {
  advice: Advice;
  evidence: Evidence | null;
}

type Kind = 'act' | 'dismiss';

/**
 * A saved suggestion stays where it is, marked as saving, for at least this long after the click:
 * the longest default double-click time. The second click of a double click then lands on its own
 * blocked button instead of on the suggestion that would have slid up under the pointer.
 */
const HOLD_MS = 500;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const TONE: Record<Advice['severity'], { label: string; dot: string }> = {
  act: { label: 'Do this', dot: 'bg-teal' },
  watch: { label: 'Keep an eye on', dot: 'bg-warn' },
  good: { label: 'Going well', dot: 'bg-good' },
};

/** Screens that exist. Anything else gets a plain note instead of a link to a page that is not there. */
const BUILT: Partial<Record<NavTarget, string>> = { measure: '/progress', eat: '/plan/eat', train: '/train', food: '/food' };
/** The camera checks exist only in the experimental camera lab, which is off unless CAMERA_COACH=on. */
const LAB: Partial<Record<NavTarget, string>> = { coach: '/camera', posture: '/camera' };
const COMING: Record<NavTarget, string> = {
  train: '',
  food: '',
  coach: 'Camera form checks are experimental and switched off here.',
  posture: 'Camera posture checks are experimental and switched off here.',
  measure: '',
  eat: '',
};
const CameraLab = createContext(false);

export function TodayReview({
  date,
  greeting,
  demoNote,
  items,
  onTrack,
  weighInsNeeded,
  cameraLab = false,
}: {
  date: string;
  greeting: string;
  demoNote?: ReactNode;
  items: ReviewItem[];
  onTrack: Advice[];
  /** Weigh-ins still missing before the scale can be judged: the empty state must not claim "on plan" before then. */
  weighInsNeeded: number;
  /** CAMERA_COACH is on: camera suggestions link to the camera lab. */
  cameraLab?: boolean;
}) {
  const toast = useToastApi();
  const [, start] = useTransition();
  const [saving, markSaving] = useOptimistic<Record<string, Kind>, [string, Kind]>({}, (s, [id, kind]) => ({ ...s, [id]: kind }));
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const inFlight = useRef(new Set<string>());
  /**
   * Saved, but the refreshed list has not rendered yet. React commits it some time after the save
   * returns (later still if another save started meanwhile), and until then the suggestion is still
   * on screen, marked as saving: it must keep ignoring clicks. Released once new items render.
   */
  const awaitingList = useRef(new Set<string>());
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    for (const id of awaitingList.current) inFlight.current.delete(id);
    awaitingList.current.clear();
  }, [items]);

  const toggle = (id: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const undo = (toastId: number, token: string) => {
    toast.update(toastId, { busy: true });
    start(async () => {
      let r: Awaited<ReturnType<typeof undoPlanChange>>;
      try {
        r = await undoPlanChange({ token });
      } catch {
        toast.update(toastId, { busy: false, tone: 'bad', text: 'Could not undo. Check your connection and try again.', action: { label: 'Try again', run: () => undo(toastId, token) } });
        return;
      }
      toast.update(toastId, r.ok ? { busy: false, text: r.message ?? 'Undone.', action: undefined } : { busy: false, tone: 'bad', text: r.error, action: undefined });
    });
  };

  const run = (advice: Advice, kind: Kind) => {
    const id = advice.id;
    if (inFlight.current.has(id)) return; // only the suggestion that is saving ignores more clicks
    inFlight.current.add(id);
    start(async () => {
      markSaving([id, kind]);
      let saved = false;
      try {
        let r: Awaited<ReturnType<typeof actOnAdvice>>;
        try {
          // The refreshed list commits when this transition ends, so the hold keeps the item in place.
          [r] = await Promise.all([(kind === 'act' ? actOnAdvice : dismissAdvice)({ id }), wait(HOLD_MS)]);
        } catch {
          const failed: number = toast.push('Could not save. Check your connection and try again.', 'bad', {
            action: {
              label: 'Try again',
              run: () => {
                toast.dismiss(failed);
                run(advice, kind);
              },
            },
          });
          return;
        }
        if (!r.ok) {
          toast.push(r.error, 'bad');
          return;
        }
        // The item leaves the list as this ends: keep keyboard focus somewhere sensible.
        if (document.activeElement?.closest(`[data-advice="${id}"]`)) heading.current?.focus({ preventScroll: true });
        const token = r.data?.undo;
        const toastId: number = toast.push(r.message ?? 'Done.', 'good', token ? { action: { label: 'Undo', run: () => undo(toastId, token) } } : undefined);
        saved = true;
      } finally {
        // A failed save leaves the suggestion in place, ready to try again at once.
        if (saved) awaitingList.current.add(id);
        else inFlight.current.delete(id);
      }
    });
  };

  const count = items.length;

  return (
    <CameraLab value={cameraLab}>
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <header>
          <p className="text-sm text-muted">{date}</p>
          <h1 className="mt-1 display text-3xl sm:text-4xl">
            {greeting} <span className="text-muted">{actCountLabel(count)}</span>
          </h1>
          {demoNote}
        </header>

        <section aria-labelledby="review-h" className="mt-8">
          <h2 id="review-h" ref={heading} tabIndex={-1} className="display text-xl outline-none">
            Your plan review
          </h2>
          {count === 0 ? (
            <Empty weighInsNeeded={weighInsNeeded} />
          ) : (
            <ol className="mt-3">
              {items.map((item, i) => {
                const lead = i === 0;
                const last = i === items.length - 1;
                return (
                  <m.li
                    key={item.advice.id}
                    data-advice={item.advice.id}
                    aria-busy={saving[item.advice.id] ? true : undefined}
                    layout="position"
                    transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                    className={
                      lead
                        ? 'mb-3 rounded-card border border-rule bg-surface p-5 sm:p-6'
                        : `-mt-px border border-rule bg-surface ${i === 1 ? 'rounded-t-card' : ''} ${last ? 'rounded-b-card' : ''}`
                    }
                  >
                    {lead ? (
                      <Lead item={item} saving={saving[item.advice.id]} onRun={(kind) => run(item.advice, kind)} />
                    ) : (
                      <Row item={item} saving={saving[item.advice.id]} open={expanded.has(item.advice.id)} onToggle={() => toggle(item.advice.id)} onRun={(kind) => run(item.advice, kind)} />
                    )}
                  </m.li>
                );
              })}
            </ol>
          )}
          {onTrack.length > 0 && (
            <m.div layout="position" transition={{ type: 'spring', stiffness: 520, damping: 42 }} className="mt-3">
              <OnTrack advice={onTrack} open={expanded.has('__on-track')} onToggle={() => toggle('__on-track')} />
            </m.div>
          )}
        </section>
      </MotionConfig>
    </LazyMotion>
    </CameraLab>
  );
}

function Empty({ weighInsNeeded }: { weighInsNeeded: number }) {
  return (
    <div className="mt-3 rounded-card border border-dashed border-rule-strong/60 p-5 sm:p-6">
      {weighInsNeeded > 0 ? (
        <>
          <p className="font-medium">Nothing to review yet.</p>
          <p className="mt-1 max-w-prose text-muted">
            The coach judges your plan from your logs. Weigh in each morning: {weighInsNeeded} more {weighInsNeeded === 1 ? 'weigh-in' : 'weigh-ins'} and it can tell whether your calories need to change. It checks again every day after that.
          </p>
        </>
      ) : (
        <>
          <p className="font-medium">Nothing needs changing today.</p>
          <p className="mt-1 text-muted">Every check that has enough data to run is on track.</p>
        </>
      )}
    </div>
  );
}

function ToneLabel({ severity }: { severity: Advice['severity'] }) {
  const tone = TONE[severity];
  return (
    <span className="flex items-center gap-2 text-xs font-medium text-muted">
      <span className={`size-2 shrink-0 rounded-full ${tone.dot}`} aria-hidden />
      {tone.label}
    </span>
  );
}

interface RunProps {
  /** Set while this suggestion's change is saving. */
  saving?: Kind;
  onRun: (kind: Kind) => void;
}

/**
 * While saving, the buttons stay focusable but refuse clicks (aria-disabled rather than disabled,
 * which would drop keyboard focus to the page). The one that was pressed says so.
 */
function Actions({ advice, saving, onRun }: { advice: Advice } & RunProps) {
  const action = advice.action;
  const nav = action?.action.type === 'navigate' ? action.action.to : null;
  const canDismiss = advice.severity !== 'good' && advice.id !== 'deload-on';
  const lab = use(CameraLab);
  const href = nav ? (BUILT[nav] ?? (lab ? LAB[nav] : undefined)) : undefined;
  const coming = nav && !href ? COMING[nav] : null;
  if (!action && !canDismiss) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {action && !nav && (
        <Button size="sm" aria-disabled={saving ? true : undefined} onClick={() => onRun('act')}>
          {saving === 'act' ? 'Saving…' : action.label}
        </Button>
      )}
      {nav && href && (
        <ButtonLink size="sm" href={href}>
          {action!.label}
        </ButtonLink>
      )}
      {canDismiss && (
        <Button size="sm" variant="ghost" aria-disabled={saving ? true : undefined} onClick={() => onRun('dismiss')}>
          {saving === 'dismiss' ? 'Saving…' : 'Not now'}
        </Button>
      )}
      {coming && <p className="text-sm text-muted">{coming}</p>}
    </div>
  );
}

function Lead({ item, saving, onRun }: { item: ReviewItem } & RunProps) {
  const { advice, evidence } = item;
  return (
    <article aria-labelledby={`a-${advice.id}`}>
      <ToneLabel severity={advice.severity} />
      <h3 id={`a-${advice.id}`} className="mt-2 display text-xl leading-snug sm:text-2xl">
        {displayText(advice.title)}
      </h3>
      <p className="mt-2 max-w-prose text-muted">{displayText(advice.body)}</p>
      {evidence && <EvidenceChart evidence={evidence} size="lg" />}
      <Actions advice={advice} saving={saving} onRun={onRun} />
    </article>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Row({ item, saving, open, onToggle, onRun }: { item: ReviewItem; open: boolean; onToggle: () => void } & RunProps) {
  const { advice, evidence } = item;
  const panel = `p-${advice.id}`;
  return (
    <article aria-labelledby={`a-${advice.id}`}>
      <h3 id={`a-${advice.id}`}>
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} className="flex w-full items-center gap-3 rounded-card px-5 py-4 text-left hover:bg-raised/60">
          <span className={`size-2 shrink-0 rounded-full ${TONE[advice.severity].dot}`} aria-hidden />
          <span className="min-w-0 flex-1 font-medium">
            {displayText(advice.title)}
            <span className="sr-only">, {TONE[advice.severity].label.toLowerCase()}</span>
          </span>
          <Chevron open={open} />
        </button>
      </h3>
      <div id={panel} hidden={!open} className="px-5 pb-5 pl-10">
        <p className="max-w-prose text-muted">{displayText(advice.body)}</p>
        {evidence && <EvidenceChart evidence={evidence} />}
        <Actions advice={advice} saving={saving} onRun={onRun} />
      </div>
    </article>
  );
}

function OnTrack({ advice, open, onToggle }: { advice: Advice[]; open: boolean; onToggle: () => void }) {
  return (
    <div className="rounded-card border border-rule/70">
      <button type="button" aria-expanded={open} aria-controls="on-track" onClick={onToggle} className="flex w-full items-center gap-3 rounded-card px-5 py-3.5 text-left text-sm text-muted hover:bg-raised/40">
        <span className="size-2 shrink-0 rounded-full bg-good/70" aria-hidden />
        <span className="flex-1">
          {advice.length} {advice.length === 1 ? 'check' : 'checks'} on track
        </span>
        <Chevron open={open} />
      </button>
      <ul id="on-track" hidden={!open} className="space-y-4 px-5 pb-5 pl-10">
        {advice.map((a) => (
          <li key={a.id}>
            <p className="font-medium">{displayText(a.title)}</p>
            <p className="mt-0.5 text-sm text-muted">{displayText(a.body)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

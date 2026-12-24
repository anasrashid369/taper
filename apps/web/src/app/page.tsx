import Image from 'next/image';
import type { ReactNode } from 'react';
import { GOAL_INFO, type Goal } from '@taper/core';
import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/logo';
import { PHOTOS, pexelsUrl, type Photo } from '@/content/photos';
import { DemoButton } from './login/demo-button';

const REPO = 'https://github.com/anasrashid369/taper';

/** The general goals. The skinny-to-muscular track has its own section below them. */
const GOAL_PHOTOS: Record<Exclude<Goal, 'lean-bulk'>, Photo> = {
  muscle: PHOTOS.curl,
  'fat-loss': PHOTOS.kettlebell,
  strength: PHOTOS.press,
  fitness: PHOTOS.squatClass,
};

export default function Home() {
  return (
    <>
      <Hero />
      <main id="main">
        <Goals />
        <LeanBulk />
        <Features />
        <Limits />
      </main>
      <Footer />
    </>
  );
}

function Hero() {
  return (
    <div className="relative isolate overflow-hidden bg-slate-950 text-white">
      <Image src={PHOTOS.hero.src} alt="" placeholder="blur" preload fetchPriority="high" fill sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
      {/* One soft navy fade, only where the text sits, so the photo stays the star. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/90 via-slate-950/60 to-slate-950/10 max-sm:bg-slate-950/65" />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <Wordmark />
          <nav className="flex items-center gap-2">
            <ButtonLink href={REPO} variant="glass" size="sm" className="max-sm:hidden">
              GitHub
            </ButtonLink>
            <ButtonLink href="/login" variant="glass" size="sm">
              Sign in
            </ButtonLink>
          </nav>
        </header>
        <section className="max-w-xl py-20 sm:py-32">
          <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">A coach that is watching every rep.</h1>
          <p className="mt-6 text-lg text-white/85">
            Taper watches your sets through your phone&rsquo;s camera, tells you how to fix your form, and adjusts your plan from what you log. Whatever
            you are training for.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <DemoButton size="lg" variant="light" />
            <ButtonLink href="/login" variant="glass" size="lg">
              Create an account
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-white/75">The demo opens with eight weeks of sample data. No sign-up needed.</p>
        </section>
      </div>
    </div>
  );
}

function Goals() {
  return (
    <section aria-labelledby="goals" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <SectionIntro id="goals" eyebrow="For every goal" title="Pick what you are training for. The plan follows.">
        Your goal sets your calories, protein and the weekly weight change Taper aims for. Change it any time.
      </SectionIntro>
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(GOAL_PHOTOS) as Array<keyof typeof GOAL_PHOTOS>).map((g) => (
          <li key={g} className="overflow-hidden rounded-2xl border border-rule bg-surface shadow-card">
            <div className="relative aspect-4/3">
              <Image src={GOAL_PHOTOS[g].src} alt={GOAL_PHOTOS[g].alt} placeholder="blur" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight">{GOAL_INFO[g].label}</h3>
              <p className="mt-1 text-sm text-muted">{GOAL_INFO[g].blurb}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TRACK_POINTS = [
  ['Six meals on a schedule', 'A plan for the day with reminders for your phone, and a 560 kcal shake you log with one tap.'],
  ['Calories that follow the scale', 'Checked every three weeks from your weigh-ins, with a step up for every 5 kg you gain.'],
  ['A tape check each month', 'Waist against chest and arms tells muscle from fat long before the mirror does.'],
  ['Three phases, then the cut', 'You move on when your lifts stall, not when the calendar says so. Neck work and an honest jawline guide included.'],
] as const;

function LeanBulk() {
  return (
    <section aria-labelledby="lean-bulk" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="grid overflow-hidden rounded-3xl border border-rule bg-surface shadow-card lg:grid-cols-2">
        <div className="relative aspect-3/2 lg:aspect-auto">
          <Image src={PHOTOS.bench.src} alt={PHOTOS.bench.alt} placeholder="blur" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="p-7 sm:p-10">
          <p className="text-sm font-medium text-accent-ink">{GOAL_INFO['lean-bulk'].label}</p>
          <h2 id="lean-bulk" className="mt-2 font-display text-3xl font-semibold tracking-tight">
            Thin, and the scale will not move?
          </h2>
          <p className="mt-3 text-muted">
            For most naturally skinny lifters the problem is food, not training. This track turns a three-year lean-bulk plan into one small step a
            day.
          </p>
          <ul className="mt-6 space-y-4">
            {TRACK_POINTS.map(([title, body]) => (
              <li key={title} className="flex gap-3">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>
                  <span className="font-medium">{title}.</span> <span className="text-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">The demo follows this track, two months in.</p>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section aria-labelledby="how" className="border-y border-rule bg-surface">
      <div className="mx-auto max-w-6xl space-y-24 px-5 py-20 sm:space-y-32 sm:px-8 sm:py-28">
        <h2 id="how" className="sr-only">
          How it works
        </h2>
        <Feature
          eyebrow="Form coach"
          title="Set your phone down. Get coached."
          media={<PhotoFrame photo={PHOTOS.coach} />}
        >
          Pose tracking runs on your phone, so video never leaves it. Taper counts reps, catches faults like shallow squats, flared elbows or a
          swinging torso, and tells you the one thing to fix. Afterwards, replay the set with your skeleton drawn over it, rep by rep.
        </Feature>
        <Feature eyebrow="Adaptive plan" title="A plan that reads your logs." media={<SampleAdvice />} flip>
          Rules check your weigh-ins, food, sleep and lifts every day. They tell you when to add weight, take a deload week or change calories, and
          always show the numbers behind it. One tap applies the change.
        </Feature>
        <Feature eyebrow="Posture and meals" title="Check posture. Snap your plate." media={<PhotoFrame photo={PHOTOS.overhead} />}>
          A front and side photo track your shoulder line and forward-head angle over the weeks. For food, take a photo: a vision model names the
          dish and estimates the portion, and you confirm it before it is logged.
        </Feature>
      </div>
    </section>
  );
}

function Limits() {
  return (
    <section aria-labelledby="limits" className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 sm:py-28">
      <h2 id="limits" className="font-display text-2xl font-semibold tracking-tight">
        Honest limits
      </h2>
      <p className="mt-4 text-muted">
        One camera sees in 2D, so it cannot judge spinal rounding or whether a load is safe for you. Form feedback is guidance, not a spotter. The
        rep classifier is trained on a public labelled dataset, and its measured accuracy is published in the repo.
      </p>
      <div className="mt-8 flex justify-center">
        <DemoButton size="lg" />
      </div>
    </section>
  );
}

function Footer() {
  const credits = Object.values(PHOTOS);
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:px-8">
        <span>Built with Next.js, MediaPipe, PyTorch and Postgres.</span>
        <span>
          Photos from Pexels:{' '}
          {credits.map((p, i) => (
            <span key={p.pexelsId}>
              <a className="underline underline-offset-4 hover:text-ink" href={pexelsUrl(p.pexelsId)}>
                {i + 1}
              </a>
              {i < credits.length - 1 && ' '}
            </span>
          ))}
        </span>
        <a className="underline underline-offset-4 hover:text-ink" href={REPO}>
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}

function SectionIntro({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-medium text-accent-ink">{eyebrow}</p>
      <h2 id={id} className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-lg text-muted">{children}</p>
    </div>
  );
}

function Feature({ eyebrow, title, media, flip, children }: { eyebrow: string; title: string; media: ReactNode; flip?: boolean; children: ReactNode }) {
  return (
    <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={flip ? 'lg:order-2' : ''}>
        <p className="text-sm font-medium text-accent-ink">{eyebrow}</p>
        <h3 className="mt-2 font-display text-3xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-4 text-lg text-muted">{children}</p>
      </div>
      <div className={flip ? 'lg:order-1' : ''}>{media}</div>
    </article>
  );
}

function PhotoFrame({ photo }: { photo: Photo }) {
  return (
    <div className="relative aspect-3/2 overflow-hidden rounded-2xl shadow-card">
      <Image src={photo.src} alt={photo.alt} placeholder="blur" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
    </div>
  );
}

/** A static picture of what the plan review looks like, built from the same tokens as the app. */
function SampleAdvice() {
  const items = [
    { dot: 'bg-accent', tag: 'Do this', title: 'Two lifts stalled: take a deload week', body: 'Bench and row have not beaten their best in three sessions.' },
    { dot: 'bg-good', tag: 'On track', title: 'Scale is on plan: +0.18 kg a week', body: 'Inside the 0.15-0.25 kg band for your goal. Change nothing.' },
  ];
  return (
    <div aria-hidden className="rounded-2xl bg-sunk p-5 sm:p-8">
      <div className="space-y-3">
        {items.map((a) => (
          <div key={a.title} className="rounded-xl border border-rule bg-surface p-4 shadow-card">
            <p className="flex items-center gap-2 text-xs font-medium text-muted">
              <span className={`size-2 rounded-full ${a.dot}`} />
              {a.tag}
            </p>
            <p className="mt-1.5 font-medium">{a.title}</p>
            <p className="mt-1 text-sm text-muted">{a.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

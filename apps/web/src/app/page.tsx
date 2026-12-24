import Image from 'next/image';
import { Suspense } from 'react';
import { GOAL_INFO, GOALS, type Goal } from '@taper/core';
import { Magnetic } from '@/components/motion/magnetic';
import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/logo';
import { PHOTOS, pexelsUrl, type Photo } from '@/content/photos';
import { CoachPreview } from './_landing/coach-preview';
import { buildPreview } from './_landing/preview-data';
import { DemoButton } from './login/demo-button';

const REPO = 'https://github.com/anasrashid369/taper';

const GOAL_PHOTOS: Record<Goal, Photo> = {
  muscle: PHOTOS.curl,
  'lean-bulk': PHOTOS.bench,
  'fat-loss': PHOTOS.kettlebell,
  strength: PHOTOS.press,
  fitness: PHOTOS.squatClass,
};

export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <HowItDecides />
        <Goals />
        <ComingNext />
        <Limits />
        <FinalCall />
      </main>
      <Footer />
    </>
  );
}

function Header() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
      <Wordmark />
      <nav aria-label="Site" className="flex items-center gap-1">
        <ButtonLink href={REPO} variant="ghost" size="sm" className="max-sm:hidden">
          GitHub
        </ButtonLink>
        <ButtonLink href="/login" prefetch={false} variant="secondary" size="sm">
          Sign in
        </ButtonLink>
      </nav>
    </header>
  );
}

function Hero() {
  // Runs the real coaching rules for every slider position while the page is built.
  const preview = buildPreview();
  return (
    <section
      aria-labelledby="hero"
      className="mx-auto grid max-w-6xl gap-14 overflow-x-clip px-5 pt-8 pb-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)] lg:items-center lg:gap-16 lg:overflow-x-visible lg:pt-14 lg:pb-32"
    >
      <div>
        <h1 id="hero" className="display text-[2.75rem] sm:text-6xl lg:text-[4.4rem]">
          A coach that adjusts as you do.
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
          Set a goal and log your weight. Taper checks the trend against the healthy range for your goal and tells you what to change, with
          the numbers behind it.
        </p>
        <div className="mt-9">
          <Suspense>
            <DemoButton
              size="lg"
              magnetic
              beside={
                <Magnetic>
                  <ButtonLink href="/login" prefetch={false} variant="secondary" size="lg">
                    Create an account
                  </ButtonLink>
                </Magnetic>
              }
              note={<p className="mt-4 text-sm text-pretty text-muted">The demo opens with eight weeks of sample data. No sign-up needed.</p>}
            />
          </Suspense>
        </div>
      </div>
      <div className="relative isolate">
        {/* One large slab in the signature gradient, leaning the way the logo's V does. Decoration only. */}
        <div
          aria-hidden
          className="absolute -inset-x-10 -top-8 -bottom-10 -z-10 bg-signature [clip-path:polygon(16%_0,100%_0,84%_100%,0_100%)] sm:-inset-x-16 lg:-top-12 lg:-right-24 lg:-bottom-14 lg:-left-20"
        />
        {/* Suspense boundaries let React hydrate each interactive part in its own short task. */}
        <Suspense>
          <CoachPreview goals={preview} />
        </Suspense>
      </div>
    </section>
  );
}

const STEPS = [
  ['Set a goal', 'Your goal, age, height and weight set your calories and protein. Five goals, from losing fat to a lean bulk.'],
  ['Log a little', 'Weigh in most mornings. Log meals when you can, and a tape check once a month if your goal uses one.'],
  [
    'Get one clear change',
    'Rules compare your 7-day average with the healthy range for your goal. When it drifts, you get one change and the numbers behind it. One tap applies it.',
  ],
] as const;

function HowItDecides() {
  return (
    <section aria-labelledby="how" className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <h2 id="how" className="display max-w-xl text-3xl sm:text-4xl">
          How it decides
        </h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="border-t border-rule-strong/40 pt-5">
              <span className="display text-sm text-teal tabular">0{i + 1}</span>
              <h3 className="mt-3 font-display text-xl font-bold tracking-tight">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Goals() {
  return (
    <section aria-labelledby="goals" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="max-w-2xl">
        <h2 id="goals" className="display text-3xl sm:text-4xl">
          Five goals. One set of rules.
        </h2>
        <p className="mt-4 text-lg text-muted">
          Each goal starts from its own calories and protein, and aims for its own rate of change. Switch any time.
        </p>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-5">
        {GOALS.map((g, i) => {
          const info = GOAL_INFO[g];
          const last = i === GOALS.length - 1;
          const kcal = info.kcalOffset === 0 ? 'Maintenance' : `${info.kcalOffset > 0 ? '+' : '−'}${Math.abs(info.kcalOffset)} kcal`;
          return (
            <li key={g} className={last ? 'col-span-2 lg:col-span-1' : ''}>
              <div className={`relative isolate overflow-hidden rounded-xl bg-raised ${last ? 'aspect-[16/9] lg:aspect-[4/5]' : 'aspect-[4/5]'}`}>
                <Image
                  src={GOAL_PHOTOS[g].src}
                  alt={GOAL_PHOTOS[g].alt}
                  placeholder="blur"
                  fill
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover grayscale contrast-[1.15]"
                />
                {/* One grade for every photo: the black-and-white image takes navy shadows and teal highlights. */}
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(170deg,#2f8f9a_0%,#173a5c_55%,#0b1a2c_100%)] mix-blend-color" />
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(170deg,transparent_40%,rgb(8_17_28/0.55))]" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold tracking-tight">{info.label}</h3>
              <p className="mt-0.5 text-sm text-muted tabular">
                {kcal} · {info.proteinPerKg.toFixed(1)} g protein per kg
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const NEXT = [
  ['Camera form coaching', 'Rep counting and form cues from your phone’s camera, and a replay of each set.'],
  ['Photo meal logging', 'Take a photo of your plate, check the guess, then log it.'],
  ['Workout logging', 'Log your sets and get the weight to use next session.'],
] as const;

function ComingNext() {
  return (
    <section aria-labelledby="next" className="border-y border-rule bg-sunk">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 id="next" className="display text-3xl sm:text-4xl">
            Coming next
          </h2>
          <p className="mt-4 text-muted">Not built yet. These are the next things on the list; nothing above depends on them.</p>
        </div>
        <ul className="divide-y divide-rule border-y border-rule">
          {NEXT.map(([title, body]) => (
            <li key={title} className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="w-fit shrink-0 rounded-full border border-rule-strong/60 px-2.5 py-0.5 text-xs text-muted">Planned</span>
              <span>
                <span className="font-semibold">{title}.</span> <span className="text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Limits() {
  return (
    <section aria-labelledby="limits" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
      <div className="max-w-2xl">
        <h2 id="limits" className="display text-3xl sm:text-4xl">
          Honest limits
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          Taper is arithmetic and rules, not a doctor. Starting calories come from a standard estimate of what a body like yours burns, and
          your weigh-ins correct it over the weeks. Every rule is a plain threshold you can read in the source. If you have a medical
          condition, check the plan with your doctor first.
        </p>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section aria-labelledby="final" className="edge-taper bg-signature text-on-ink">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-end lg:gap-16">
        <div>
          {/* Ink on the gradient: 4.9:1 at the blue end. White would be 3.9:1. */}
          <h2 id="final" className="display max-w-2xl text-4xl sm:text-6xl">
            See it with eight weeks of data.
          </h2>
          <p className="mt-5 max-w-xl text-lg font-medium">The demo is a full account with weigh-ins, meals and a plan review. Nothing to fill in.</p>
        </div>
        {/* The button, its progress and any error keep the page's own dark colours. */}
        <div className="rounded-[20px] bg-paper p-6 text-ink shadow-card sm:p-7">
          <Suspense>
            <DemoButton size="lg" note={<p className="mt-4 text-sm text-muted">No sign-up needed.</p>} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const credits = Object.values(GOAL_PHOTOS);
  return (
    <footer className="border-t border-rule bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:px-8">
        <span>Built with Next.js, React, TypeScript and Postgres.</span>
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

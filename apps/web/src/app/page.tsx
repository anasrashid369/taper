import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/logo';
import { DemoButton } from './login/demo-button';

const FEATURES = [
  {
    n: '01',
    title: 'A coach that watches your set',
    body: 'Point your phone at the rack. Pose tracking runs on your device, counts reps, and flags faults like shallow squats, flared elbows or a swinging torso, then tells you what to fix.',
  },
  {
    n: '02',
    title: 'Replay every set as a skeleton',
    body: 'Scrub through the set with the skeleton drawn over it. Each rep is scored, and the frame where form broke is marked.',
  },
  {
    n: '03',
    title: 'Posture checks for the V-taper',
    body: 'A front photo tracks your shoulder-to-hip ratio as your lats and delts grow. A side photo measures forward-head angle for neck and posture work.',
  },
  {
    n: '04',
    title: 'A plan that adjusts itself',
    body: 'Rules read your weigh-ins, food and lifts, then tell you when to add weight, take a deload week or eat 150 kcal more. Each suggestion comes with the numbers behind it.',
  },
  {
    n: '05',
    title: 'Log a meal from a photo',
    body: 'Snap your plate. A vision model names the dish and estimates the portion. You confirm or correct it, and it is logged with calories and protein.',
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <Wordmark />
        <nav className="flex items-center gap-2">
          <ButtonLink href="https://github.com/anasrashid369/taper" variant="ghost" size="sm">
            GitHub
          </ButtonLink>
          <ButtonLink href="/login" variant="secondary" size="sm">
            Sign in
          </ButtonLink>
        </nav>
      </header>

      <main id="main">
        <section className="grid gap-10 py-14 sm:py-24 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <p className="mb-5 font-mono text-xs tracking-wider text-muted uppercase">For skinny beginners building a V-taper</p>
            <h1 className="font-serif text-5xl leading-[1.02] sm:text-7xl">
              Train like someone is <em className="text-accent-ink">watching</em>. Because something is.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Taper films your sets and corrects your form, tracks your posture, and changes your plan from what you actually log: weight, food,
              sleep and lifts.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <DemoButton size="lg" />
              <ButtonLink href="/login" variant="secondary" size="lg">
                Create an account
              </ButtonLink>
            </div>
            <p className="mt-3 text-sm text-muted">The demo opens with eight weeks of sample training data. No sign-up needed.</p>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-rule pt-6 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            {[
              ['On-device', 'pose tracking: video never leaves your phone'],
              ['9 rules', 'reading your logs every day'],
              ['56', 'exercises with cues and common mistakes'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-serif text-3xl">{k}</dt>
                <dd className="text-sm text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="features" className="border-t border-rule py-16">
          <h2 id="features" className="sr-only">
            Features
          </h2>
          <ol className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.n}>
                <p className="font-mono text-xs text-accent-ink">{f.n}</p>
                <h3 className="mt-2 font-serif text-2xl">{f.title}</h3>
                <p className="mt-2 text-muted">{f.body}</p>
              </li>
            ))}
            <li className="rounded-xl border border-rule bg-surface p-5">
              <p className="font-mono text-xs text-muted">Honest limits</p>
              <p className="mt-2 text-sm text-muted">
                One camera sees in 2D, so it cannot judge spinal rounding or whether a load is safe. Form feedback is guidance, not a spotter. The
                rep classifier is trained on a public labelled dataset, and its measured accuracy is published in the repo.
              </p>
            </li>
          </ol>
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-rule py-8 text-sm text-muted">
        <span>Built with Next.js, MediaPipe, PyTorch and Postgres.</span>
        <a className="underline underline-offset-4 hover:text-ink" href="https://github.com/anasrashid369/taper">
          Source on GitHub
        </a>
      </footer>
    </div>
  );
}

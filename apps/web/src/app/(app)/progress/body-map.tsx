import { MEASUREMENT_SITES, SITE_INFO, type MeasurementSite } from '@taper/core';

/** A simple front outline, one shape per tape site. Both arms are the same site. */
const SHAPES: Record<MeasurementSite, string[]> = {
  neck: ['M89 50h22v15H89z'],
  shoulders: ['M44 70q4-6 16-7h80q12 1 16 7l4 16H40z'],
  chest: ['M54 86h92l-4 40H58z'],
  waist: ['M58 126h84l-8 46H66z'],
  arm: ['M40 86h13l-2 46-4 40H35l-3-40z', 'M147 86h13l8 46-3 40h-12l-4-40z'],
};

/**
 * Shades the sites that grew between the first and last tape check, darker for more growth.
 * It says only where the tape grew; the table beside it has the numbers.
 */
export function BodyMap({ delta }: { delta: Partial<Record<MeasurementSite, number>> }) {
  const grew = MEASUREMENT_SITES.filter((s) => (delta[s] ?? 0) > 0);
  const most = Math.max(...grew.map((s) => delta[s]!), 0.1);
  const fill = (s: MeasurementSite) => {
    const d = delta[s];
    if (d === undefined || d <= 0) return { className: 'fill-raised', opacity: 1 };
    return { className: 'fill-teal', opacity: 0.25 + 0.65 * Math.min(d / most, 1) };
  };

  return (
    <figure className="mx-auto max-w-60 md:w-44">
      <svg viewBox="0 0 200 300" className="mx-auto w-28 md:w-full" aria-hidden>
        {/* head, hips and legs: outline only */}
        <circle cx="100" cy="30" r="18" className="fill-none stroke-rule-strong" strokeWidth="2" />
        <path d="M66 172h68l6 32-10 88h-22l-8-74-8 74H70l-10-88z" className="fill-none stroke-rule-strong" strokeWidth="2" strokeLinejoin="round" />
        {MEASUREMENT_SITES.flatMap((s) =>
          SHAPES[s].map((d, i) => {
            const f = fill(s);
            return <path key={`${s}${i}`} d={d} className={`${f.className} stroke-paper`} fillOpacity={f.opacity} strokeWidth="2.5" strokeLinejoin="round" />;
          }),
        )}
      </svg>
      <figcaption className="mt-3 text-center text-xs text-muted">
        {grew.length ? `Shaded where the tape grew: ${grew.map((s) => SITE_INFO[s].label.toLowerCase()).join(', ')}.` : 'No site grew between these checks.'}
      </figcaption>
    </figure>
  );
}

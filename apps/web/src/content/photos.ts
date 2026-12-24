import type { StaticImageData } from 'next/image';
import coachSession from '@/assets/photos/coach-session.jpg';
import heroDeadlift from '@/assets/photos/hero-deadlift.jpg';
import lifterBench from '@/assets/photos/lifter-bench.jpg';
import lifterCurl from '@/assets/photos/lifter-curl.jpg';
import lifterDumbbellPress from '@/assets/photos/lifter-dumbbell-press.jpg';
import lifterKettlebell from '@/assets/photos/lifter-kettlebell.jpg';
import lifterOverhead from '@/assets/photos/lifter-overhead.jpg';
import squatClass from '@/assets/photos/squat-class.jpg';

export interface Photo {
  src: StaticImageData;
  alt: string;
  /** Pexels photo id: credited in the footer. Free to use under the Pexels licence. */
  pexelsId: number;
}

export const PHOTOS = {
  hero: { src: heroDeadlift, alt: 'A lifter setting up for a barbell deadlift on a gym floor', pexelsId: 841130 },
  coach: { src: coachSession, alt: 'A coach checking in with a client between sets at the gym', pexelsId: 6455927 },
  bench: { src: lifterBench, alt: 'A young man pressing a barbell on a flat bench in a busy gym', pexelsId: 3837757 },
  curl: { src: lifterCurl, alt: 'A woman doing dumbbell curls by a bright window', pexelsId: 3757376 },
  press: { src: lifterDumbbellPress, alt: 'An older man pressing a dumbbell in a gym', pexelsId: 6922172 },
  kettlebell: { src: lifterKettlebell, alt: 'A man doing push-ups on kettlebells in a large gym', pexelsId: 4720236 },
  overhead: { src: lifterOverhead, alt: 'A man pressing a dumbbell overhead with good posture', pexelsId: 6550851 },
  squatClass: { src: squatClass, alt: 'A group class doing bodyweight squats in a brick studio', pexelsId: 3775566 },
} satisfies Record<string, Photo>;

export const pexelsUrl = (id: number) => `https://www.pexels.com/photo/${id}/`;

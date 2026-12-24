import Image from 'next/image';
import type { Photo } from '@/content/photos';

/**
 * A photo with Taper's one grade: black and white, then navy shadows and teal highlights, so
 * photos from different sources read as one set. Fills its parent, which must be `relative`.
 */
export function GradedPhoto({ photo, sizes, alt = photo.alt }: { photo: Photo; sizes: string; alt?: string }) {
  return (
    <>
      <Image src={photo.src} alt={alt} placeholder="blur" fill sizes={sizes} className="object-cover grayscale contrast-[1.15]" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(170deg,#2f8f9a_0%,#173a5c_55%,#0b1a2c_100%)] mix-blend-color" />
    </>
  );
}

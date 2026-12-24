import type { Metadata, Viewport } from 'next';
import { Archivo, Instrument_Sans } from 'next/font/google';
import './globals.css';

/** Headlines and big numbers. Variable width, so `display` can widen it slightly. */
const headline = Archivo({ variable: '--font-headline', subsets: ['latin'], axes: ['wdth'], display: 'swap' });
/** Body text. */
const body = Instrument_Sans({ variable: '--font-body', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Taper: a gym coach that adjusts as you do', template: '%s · Taper' },
  description:
    'Pick a goal, log your weight, meals and measurements, and Taper adjusts your calories and plan, telling you why. For building muscle, losing fat, getting stronger or staying fit.',
  applicationName: 'Taper',
};

export const viewport: Viewport = {
  themeColor: '#08111c',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${headline.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-[15px] leading-normal">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-on-ink"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}

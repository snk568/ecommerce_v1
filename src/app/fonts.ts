import { Noto_Sans_Tamil, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';

/**
 * A high-contrast serif for display and a warm grotesque for everything else.
 * Noto Sans Tamil covers the Tamil script, which neither of the other two do.
 *
 * All three are loaded as variable fonts and self-hosted by Next, so there is
 * no request to a third-party font host on first paint.
 */
export const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  variable: '--font-noto-tamil',
  display: 'swap',
});

export const fontVariables = [playfair.variable, jakarta.variable, notoTamil.variable].join(' ');

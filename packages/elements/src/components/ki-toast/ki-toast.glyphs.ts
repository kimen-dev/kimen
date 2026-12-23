import type { KiToastTone } from './ki-toast.timing';

// One glyph per tone (I-6), drawn in the tone's icon ink. Decorative: the
// message carries the meaning, so the icon is hidden from assistive
// technology. Paths on a 20 x 20 grid, even-odd filled.
export const TONE_GLYPHS: Record<KiToastTone, string> = {
  // The information mark as an outline: the filled one is the info tone's.
  neutral: 'M10 2a8 8 0 1 0 .01 0Zm0 1.5a6.5 6.5 0 1 1-.01 0ZM9.25 9h1.5v5h-1.5zm0-3h1.5v1.5h-1.5z',
  info: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-.75 3.5h1.5V7h-1.5V5.5Zm0 3h1.5v6h-1.5v-6Z',
  success:
    'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1.2 11.4-3.2-3.2 1.06-1.06 2.14 2.14 4.54-4.54 1.06 1.06-5.6 5.6Z',
  warning: 'M10 2.5 1.5 17.5h17L10 2.5Zm-.75 5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5V14Z',
  danger: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-.75 4h1.5v5.5h-1.5V6Zm0 7h1.5v1.5h-1.5V13Z',
};

export const isToastTone = (value: string): value is KiToastTone =>
  Object.hasOwn(TONE_GLYPHS, value);

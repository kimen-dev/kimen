import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';
import jetBrains from '../assets/fonts/JetBrainsMono-Regular.ttf';
import roboto from '../assets/fonts/RobotoMono-Variable.ttf';
import robotoItalic from '../assets/fonts/RobotoMono-Italic-Variable.ttf';

// Register the exact families selected by the native theme before any example
// is mounted, including the code pane and its gutter.
const families = [
  {
    fontFamily: 'JetBrains Mono',
    fontDefinitions: [{ path: jetBrains }],
  },
  {
    fontFamily: 'Roboto Mono',
    fontDefinitions: [{ path: roboto }, { path: robotoItalic }],
  },
];

export function GalleryFonts({ children }: { readonly children: ReactNode }) {
  const [loaded, error] = useFonts(families);
  if (error) throw error;
  return loaded ? children : null;
}

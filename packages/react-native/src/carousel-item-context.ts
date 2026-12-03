import { createContext } from 'react';

export const carouselItem = Symbol();
export const CarouselItemContext = createContext<{
  name: string;
  description: string;
  visible: boolean;
  fullScreen: boolean;
} | null>(null);

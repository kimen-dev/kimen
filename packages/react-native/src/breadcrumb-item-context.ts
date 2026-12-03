import { createContext } from 'react';
import type { Ref } from 'react';
import type { OverlayFocusTarget } from './overlay-focus.js';

export const breadcrumbItem = Symbol();

export const BreadcrumbItemContext = createContext<{
  current: boolean;
  inModal?: boolean;
  entry?: Ref<OverlayFocusTarget>;
  dismiss?: () => void;
} | null>(null);

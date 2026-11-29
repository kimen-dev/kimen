import type { KiToolbarVariant } from './ki-toolbar';

export function hasToolbarCompanion(variant: KiToolbarVariant): boolean {
  return variant === 'floating';
}

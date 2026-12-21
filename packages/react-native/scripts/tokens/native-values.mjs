import { resolveModeTokens } from '../../../tokens/scripts/theme-stylesheet.mjs';

import { projectNativeProfile } from './project-native-profile.mjs';

/** Resolve from the original values so a mode can reassign an alias before its consumers read it. */
export function resolveNativeComposition(dictionary, mode, resolveMix, included, scheme = 'light') {
  return projectNativeProfile(
    resolveModeTokens(dictionary, mode, scheme),
    resolveMix,
    included,
    undefined,
    mode === 'contrast-more',
  );
}

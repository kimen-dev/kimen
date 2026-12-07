import { use, useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';

import { resolveKiTreeItemProps } from './generated/ki-tree-item.js';
import type {
  NativeComponentTag,
  NativeConsumerThemeId,
  NativeDensity,
  NativeScheme,
  NativeThemeIdentity,
  NativeThemeName,
  NativeThemeSource,
  NativeTokenGroup,
  NativeTokens,
  NativeTypography,
} from './generated/theme-types.js';

import { Theme, useThemeContext } from './theme-context.js';
import type { DisclosureLabels, KimenTheme, NativeSafeAreaInsets } from './theme-context.js';

export type * from './generated/theme-types.js';
export type { KimenTheme, NativeSafeAreaInsets } from './theme-context.js';

export interface KimenThemeProviderProps {
  /** Selector from the app's chosen native token entry. */
  readonly theme: NativeThemeSource;
  readonly scheme?: NativeScheme;
  readonly density?: NativeDensity;
  readonly tokens?: Partial<NativeTokens>;
  readonly groups?: readonly NativeTokenGroup[];
  readonly onNavigate?: (href: string) => void;
  /** Full-window safe-area insets in dp. Pass all four edges, using logical inline edges. */
  readonly safeAreaInsets?: NativeSafeAreaInsets;
  /** Localized Android disclosure actions and state announcements. Use {name} to position the trigger name. */
  readonly disclosureLabels?: {
    readonly expand: string;
    readonly collapse: string;
    readonly expanded?: string;
    readonly collapsed?: string;
  };
  readonly typography?: Partial<NativeTypography>;
  readonly children?: ReactNode;
}

const { expandLabel, collapseLabel } = resolveKiTreeItemProps({ itemKey: '' });
const defaultDisclosureLabels: DisclosureLabels = {
  expand: expandLabel,
  collapse: collapseLabel,
  expanded: 'Expanded',
  collapsed: 'Collapsed',
};

function resolveDisclosureLabels(
  labels: NonNullable<KimenThemeProviderProps['disclosureLabels']>,
): DisclosureLabels {
  return {
    expand: labels.expand.trim() ? labels.expand : defaultDisclosureLabels.expand,
    collapse: labels.collapse.trim() ? labels.collapse : defaultDisclosureLabels.collapse,
    expanded: labels.expanded?.trim() ? labels.expanded : defaultDisclosureLabels.expanded,
    collapsed: labels.collapsed?.trim() ? labels.collapsed : defaultDisclosureLabels.collapsed,
  };
}

type PreferenceEvent = Parameters<typeof AccessibilityInfo.addEventListener>[0];

function usePreference(
  read: () => Promise<boolean>,
  event: PreferenceEvent,
  enabled: boolean,
): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let receivedEvent = false;
    const subscription = AccessibilityInfo.addEventListener(event, (value) => {
      if (typeof value === 'boolean') {
        receivedEvent = true;
        setValue(value);
      }
    });
    Promise.resolve()
      .then(read)
      .then(
        (value) => {
          if (active && !receivedEvent) setValue(value);
        },
        () => {
          if (active && !receivedEvent) setValue(false);
        },
      );
    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled, event, read]);
  return value;
}

// Preserve explicit provider overrides when a component adopts a new visual role.
const componentTokenAliases = [
  ['ki-button-group-bg', 'ki-button-group-toolbar-bg'],
  ['ki-button-group-border-color', 'ki-button-group-toolbar-border-color'],
  ['ki-button-group-radius', 'ki-button-group-toolbar-radius'],
  ['ki-combobox-field-bg', 'ki-combobox-field-resting-bg'],
  ['ki-icon-button-sm-icon-size', 'ki-icon-button-sm-display-icon-size'],
  ['ki-icon-button-sm-spinner-size', 'ki-icon-button-sm-display-spinner-size'],
  ['ki-tooltip-rich-radius', 'ki-tooltip-rich-bubble-radius'],
  ['ki-tooltip-rich-shadow', 'ki-tooltip-rich-elevation-shadow'],
] as const satisfies readonly (readonly [keyof NativeTokens, keyof NativeTokens])[];

const preferences = {
  motion: () => AccessibilityInfo.isReduceMotionEnabled(),
  transparency: () => AccessibilityInfo.isReduceTransparencyEnabled(),
  bold: () => AccessibilityInfo.isBoldTextEnabled(),
  iosContrast: () => AccessibilityInfo.isDarkerSystemColorsEnabled(),
  androidContrast: () => AccessibilityInfo.isHighTextContrastEnabled(),
};

function themeIdentity(value: {
  theme: NativeThemeName;
  identity?: NativeConsumerThemeId;
}): NativeThemeIdentity {
  return value.identity ?? value.theme;
}

/** Supplies the application's theme and platform preferences to native Kimen views. */
export function KimenThemeProvider({
  theme,
  scheme,
  density,
  tokens,
  typography,
  children,
  groups,
  onNavigate,
  safeAreaInsets,
  disclosureLabels,
}: KimenThemeProviderProps): ReactElement {
  const context = use(Theme);
  const parent = context?.value ?? null;
  const deviceScheme = useColorScheme();
  const { fontScale } = useWindowDimensions();
  const ios = Platform.OS === 'ios';
  const android = Platform.OS === 'android';
  const reducedMotion = usePreference(preferences.motion, 'reduceMotionChanged', parent === null);
  const reduceTransparency = usePreference(
    preferences.transparency,
    'reduceTransparencyChanged',
    ios && parent === null,
  );
  const boldText = usePreference(preferences.bold, 'boldTextChanged', ios && parent === null);
  const iosContrast = usePreference(
    preferences.iosContrast,
    'darkerSystemColorsChanged',
    ios && parent === null,
  );
  const androidContrast = usePreference(
    preferences.androidContrast,
    'highTextContrastChanged',
    android && parent === null,
  );
  const [scope] = useState(() => ({}));
  const direction = I18nManager.isRTL ? 'rtl' : 'ltr';
  const value = useMemo(() => {
    const selectedScheme = scheme ?? parent?.scheme;
    const selectedDensity = density ?? parent?.density;
    const resolved = theme({
      deviceScheme,
      ...(selectedScheme === undefined ? {} : { scheme: selectedScheme }),
      ...(selectedDensity === undefined ? {} : { density: selectedDensity }),
      reducedMotion: parent?.reducedMotion ?? reducedMotion,
      reducedTransparency: parent?.reducedTransparency ?? reduceTransparency,
      increasedContrast: parent?.increasedContrast ?? (iosContrast || androidContrast),
      boldText: parent?.boldText ?? boldText,
      fontScale,
    });
    const identity = themeIdentity(resolved);
    const selectedGroups = new Map<NativeComponentTag, NativeTokenGroup>(
      parent && themeIdentity(parent) === identity ? context?.groups : undefined,
    );
    for (const group of groups ?? []) {
      const owner = themeIdentity(group);
      if (owner !== identity) throw new Error(`Token group ${group.component} belongs to ${owner}`);
      selectedGroups.set(group.component, group);
    }
    const groupTokens = {};
    for (const group of selectedGroups.values()) {
      Object.assign(
        groupTokens,
        group.select({
          scheme: resolved.scheme,
          density: resolved.density,
          increasedContrast: resolved.increasedContrast,
          reducedTransparency: resolved.reducedTransparency,
        }),
      );
    }
    const mergedTokens = { ...resolved.tokens, ...groupTokens, ...tokens };
    for (const [legacy, role] of componentTokenAliases) {
      if (tokens?.[legacy] !== undefined && tokens[role] === undefined) {
        Object.assign(mergedTokens, { [role]: tokens[legacy] });
      }
    }
    const value: KimenTheme = {
      ...resolved,
      direction,
      tokens: Object.freeze(mergedTokens),
      typography: typography
        ? Object.freeze({ ...resolved.typography, ...typography })
        : resolved.typography,
    };
    return {
      value,
      scope,
      groups: selectedGroups,
      route: onNavigate ?? context?.route,
      safeAreaInsets: safeAreaInsets ?? context?.safeAreaInsets,
      disclosureLabels: disclosureLabels
        ? resolveDisclosureLabels(disclosureLabels)
        : (context?.disclosureLabels ?? defaultDisclosureLabels),
    };
  }, [
    theme,
    scope,
    scheme,
    density,
    tokens,
    typography,
    groups,
    onNavigate,
    safeAreaInsets,
    disclosureLabels,
    context,
    parent,
    deviceScheme,
    fontScale,
    direction,
    reducedMotion,
    reduceTransparency,
    iosContrast,
    androidContrast,
    boldText,
  ]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

/** Reads the closest application's native Kimen theme. */
export function useKimenTheme(): KimenTheme {
  return useThemeContext().value;
}

/** Identifies the selected built-in or application-owned theme. */
export function useKimenThemeIdentity(): NativeThemeIdentity {
  return themeIdentity(useKimenTheme());
}

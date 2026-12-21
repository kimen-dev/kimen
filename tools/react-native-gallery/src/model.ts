import type {
  NativeComponentTag,
  NativeDensity,
  NativeScheme,
  NativeThemeSource,
  NativeTokenGroup,
  NativeTokens,
} from '@kimen/react-native/theme';
import type { AccessibilityRole, Role } from 'react-native';

export interface ThemeEntry {
  readonly id: string;
  readonly select: NativeThemeSource;
  readonly groups: readonly NativeTokenGroup[];
}

export interface Appearance {
  readonly themeId: string;
  readonly scheme: NativeScheme;
  readonly density: NativeDensity;
  readonly largeText: boolean;
  readonly reducedMotion: boolean;
  readonly increasedContrast: boolean;
}

export interface DeviceCheck {
  readonly id: string;
  readonly outcome: string;
  readonly states?: readonly string[];
  readonly exercises?: readonly DeviceExercise[];
}

type DeviceTarget =
  | { readonly role: AccessibilityRole | Role; readonly name: string; readonly index?: number }
  | { readonly label: string }
  | { readonly displayValue: string }
  | { readonly text: string }
  | { readonly testId: string };

export type ExerciseStep =
  | {
      readonly op: 'press' | 'visible' | 'absent' | 'passive' | 'target' | 'focus' | 'longPress';
      readonly target: DeviceTarget;
    }
  | {
      readonly op: 'type' | 'event' | 'accessibility' | 'pressAndRequestFocus';
      readonly target: DeviceTarget;
      readonly value: string;
    }
  | {
      readonly op: 'style' | 'prop';
      readonly target: DeviceTarget;
      readonly key: string;
      readonly value: unknown;
    }
  | { readonly op: 'state'; readonly target: DeviceTarget; readonly value: object }
  | { readonly op: 'modalEntry' | 'modalReturn'; readonly value: string }
  | { readonly op: 'dialogMotion'; readonly target: DeviceTarget }
  | { readonly op: 'buttonBounds'; readonly target: DeviceTarget; readonly lineHeight: number }
  | { readonly op: 'announcement'; readonly value: string }
  | { readonly op: 'scrollRequest'; readonly animated: boolean }
  | { readonly op: 'swipe'; readonly target: DeviceTarget; readonly x: number; readonly y: number }
  | {
      readonly op: 'scrollBack' | 'scrollEnd' | 'compactLargeText' | 'scrimInside' | 'scrimOutside';
    };

type ExerciseMutation =
  | {
      readonly kind:
        | 'hide'
        | 'state'
        | 'prop'
        | 'style'
        | 'activatePassive'
        | 'disableFocus'
        | 'shrink';
      readonly step: number;
    }
  | {
      readonly kind:
        | 'skipDismissal'
        | 'omitModalTarget'
        | 'omitFieldTarget'
        | 'alwaysReduceMotion'
        | 'skipTextScale';
      readonly step: number;
    };

interface DeviceExercise {
  readonly state: string;
  readonly steps: readonly ExerciseStep[];
  readonly mutation: ExerciseMutation;
}

interface FixtureState {
  readonly id: string;
  readonly title: string;
  /** What sets a generated state apart, shown under its position. */
  readonly description?: string;
  readonly demo?:
    | 'loading'
    | 'routing'
    | 'traversal'
    | 'toggle-toolbar'
    | 'chip-removal'
    | 'programmatic-open'
    | 'page-results'
    | 'scrollback'
    | 'guarded-drawer'
    | 'fab-threshold'
    | 'alert-actions'
    | 'passive-alert'
    | 'shipping-form';
}

export type Fixture = string | FixtureNode;
export interface FixtureNode {
  readonly tag: string;
  readonly state?: FixtureState;
  readonly fieldName?: string;
  readonly messageAction?: 'good' | 'bad';
  readonly direction?: 'ltr' | 'rtl';
  readonly clockOffset?: number;
  readonly conversationDayOffsets?: Readonly<Record<string, number>>;
  readonly expectedText?: readonly string[];
  readonly tokenOverrides?: Partial<NativeTokens>;
  readonly props: Readonly<Record<string, unknown>>;
  readonly children: readonly Fixture[];
  readonly slots: Readonly<Record<string, readonly Fixture[]>>;
}

export interface FixtureSvgShape {
  readonly tag: 'path' | 'circle' | 'rect';
  readonly geometry: Readonly<Record<string, string>>;
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: string;
}

export function* fixtureNodes(node: Fixture): IterableIterator<FixtureNode> {
  if (typeof node === 'string') return;
  yield node;
  for (const child of node.children) yield* fixtureNodes(child);
  for (const content of Object.values(node.slots))
    for (const child of content) yield* fixtureNodes(child);
}

export interface Page {
  readonly tag: NativeComponentTag;
  readonly examples: readonly FixtureNode[];
  readonly states: readonly FixtureState[];
  readonly checks: readonly DeviceCheck[];
}

export const schemes = ['light', 'dark'] as const satisfies readonly NativeScheme[];
export const densities = [
  'default',
  'compact',
  'touch',
] as const satisfies readonly NativeDensity[];

export function initialAppearance(themeId: string): Appearance {
  return {
    themeId,
    scheme: 'light',
    density: 'default',
    largeText: false,
    reducedMotion: false,
    increasedContrast: false,
  };
}

export function visiblePages(pages: readonly Page[], query: string): readonly Page[] {
  const terms = query
    .toLowerCase()
    .split(/[\s-]+/u)
    .filter(Boolean);
  return pages.filter(({ tag }) => terms.every((term) => tag.includes(term)));
}

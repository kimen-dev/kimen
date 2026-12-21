import { useKimenTheme } from '@kimen/react-native/theme';
import { useState } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy } from './copy';
import type { Appearance, ThemeEntry } from './model';
import { densities, schemes } from './model';

export function useGalleryFocus() {
  const { tokens } = useKimenTheme();
  const [focused, setFocused] = useState(false);
  return {
    focus: () => setFocused(true),
    blur: () => setFocused(false),
    outline: focused
      ? {
          outlineColor: tokens['ki-focus-ring-color'],
          outlineWidth: tokens['ki-focus-ring-width'],
          outlineOffset: tokens['ki-focus-ring-offset'],
        }
      : {},
  };
}

export function GalleryText({
  children,
  heading = false,
  strong = false,
  summary = false,
}: {
  readonly children: ReactNode;
  readonly heading?: boolean;
  readonly strong?: boolean;
  readonly summary?: boolean;
}) {
  const { tokens, typography, boldText } = useKimenTheme();
  const { fontFamily, fontSize, fontWeight, lineHeight } =
    typography[summary ? 'body-1' : heading ? 'title-2' : 'body-2'];
  return (
    <Text
      allowFontScaling
      {...(heading ? { accessibilityRole: 'header' as const } : {})}
      style={{
        color: tokens['ki-text-high-em'],
        ...(summary ? { fontFamily } : {}),
        fontSize,
        fontWeight: summary
          ? boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-typography-weight-body-medium']
          : strong
            ? tokens['ki-typography-weight-body-bold']
            : fontWeight,
        lineHeight,
      }}
    >
      {children}
    </Text>
  );
}

/** An authored standalone link inherits its ink, decoration and weight from KiLink. */
export function GalleryLinkText({
  children,
  role,
}: {
  readonly children: string;
  readonly role: 'body-1' | 'title-1';
}) {
  const { typography } = useKimenTheme();
  const { fontSize, lineHeight } = typography[role];
  return (
    <Text allowFontScaling style={{ fontSize, lineHeight }}>
      {children}
    </Text>
  );
}

export function Action({
  label,
  onPress,
  role = 'button',
  checked,
  selected,
  disabled = false,
  expanded,
  ref,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly role?: 'button' | 'checkbox' | 'radio';
  readonly checked?: boolean;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly expanded?: boolean;
  readonly ref?: Ref<ComponentRef<typeof Pressable>>;
}) {
  const { tokens, typography } = useKimenTheme();
  const { focus, blur, outline } = useGalleryFocus();
  const active = checked || selected;
  const checkable = role === 'checkbox' || selected !== undefined;
  const mark = active ? (role === 'radio' ? '◉' : '✓') : '○';
  const showMark = checkable || role === 'radio';
  const target = tokens['ki-layout-touch-target'];
  const { fontSize, fontWeight, lineHeight } = typography['body-1'];
  return (
    <Pressable
      ref={ref}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{
        disabled,
        ...(checked === undefined ? {} : { checked }),
        ...(selected === undefined ? {} : { selected }),
        ...(expanded === undefined ? {} : { expanded }),
      }}
      disabled={disabled}
      focusable={!disabled}
      onAccessibilityTap={disabled ? undefined : onPress}
      onBlur={blur}
      onFocus={focus}
      onPress={onPress}
      style={({ pressed }) => ({
        justifyContent: 'center',
        minHeight: Math.max(target, tokens['ki-button-lg-height'] ?? target),
        minWidth: target,
        paddingInline: tokens['ki-layout-spacing-lg'],
        paddingBlock: tokens['ki-layout-spacing-sm'],
        borderWidth: tokens['ki-layout-border-width'],
        borderColor: tokens['ki-outline-control'],
        borderRadius: tokens['ki-button-lg-radius'],
        backgroundColor:
          active || pressed ? tokens['ki-surface-primary-low-em'] : tokens['ki-surface-base'],
        ...outline,
      })}
    >
      {({ pressed }) => (
        <Text
          allowFontScaling
          style={{
            fontSize,
            fontWeight,
            lineHeight,
            color: disabled
              ? tokens['ki-text-med-em']
              : active || pressed
                ? tokens['ki-text-primary-on-primary-light']
                : tokens['ki-text-high-em'],
          }}
        >
          {showMark ? `${mark} ${label}` : label}
        </Text>
      )}
    </Pressable>
  );
}

function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly value: T;
  readonly options: readonly T[];
  readonly onChange: (choice: T) => void;
}) {
  const { tokens } = useKimenTheme();
  const gap = tokens['ki-layout-spacing-sm'];
  return (
    <View style={{ gap }}>
      <GalleryText heading>{label}</GalleryText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}
      >
        {options.map((option) => (
          <Action
            key={option}
            label={option}
            role="radio"
            checked={option === value}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}

export function AppearanceControls({
  themes,
  settings,
  update,
}: {
  readonly themes: readonly ThemeEntry[];
  readonly settings: Appearance;
  readonly update: (next: Partial<Appearance>) => void;
}) {
  const { direction, tokens } = useKimenTheme();
  return (
    <View style={{ gap: tokens['ki-layout-spacing-md'] }}>
      <OptionGroup
        label={copy.theme}
        value={settings.themeId}
        options={themes.map(({ id }) => id)}
        onChange={(themeId) => update({ themeId })}
      />
      <OptionGroup
        label={copy.scheme}
        value={settings.scheme}
        options={schemes}
        onChange={(scheme) => update({ scheme })}
      />
      <OptionGroup
        label={copy.density}
        value={settings.density}
        options={densities}
        onChange={(density) => update({ density })}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-layout-spacing-sm'] }}>
        <Action
          role="checkbox"
          label={copy.largeText}
          checked={settings.largeText}
          onPress={() => update({ largeText: !settings.largeText })}
        />
        <Action
          role="checkbox"
          label={copy.motion}
          checked={settings.reducedMotion}
          onPress={() => update({ reducedMotion: !settings.reducedMotion })}
        />
        <Action
          role="checkbox"
          label={copy.contrast}
          checked={settings.increasedContrast}
          onPress={() => update({ increasedContrast: !settings.increasedContrast })}
        />
      </View>
      <GalleryText>{copy.layoutDirection(direction)}</GalleryText>
    </View>
  );
}

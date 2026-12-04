export const accountThemes = [
  { value: 'light', icon: 'sun' },
  { value: 'dark', icon: 'moon' },
  { value: 'system', icon: 'monitor' },
] as const;

export function plainAccountItem(type: string | null | undefined): boolean {
  return type == null || type === 'item';
}

export function accountSelection(
  current: string | undefined,
  value: string,
  theme: string | undefined,
): string {
  return theme ? (theme === current ? '' : theme) : value;
}

export function accountAvatar(
  name: string,
  avatar: string,
  src?: string,
  initials?: string,
): readonly [src: string | undefined, initials: string] {
  const hint = avatar.trim();
  const isImage = /^(?:https?:\/\/|[./])|\/|\.(?:png|jpe?g|gif|webp|svg)(?:[?#]|$)/iu.test(hint);
  return [
    src ?? (isImage ? hint : undefined),
    initials ??
      (hint && !isImage
        ? hint
        : name
            .trim()
            .split(/\s+/u, 2)
            .map((part) => part.charAt(0))
            .join('')),
  ];
}

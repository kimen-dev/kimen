export function avatarPresentation(
  src: string | undefined,
  initials: string | undefined,
  portraitFailed: boolean,
): readonly [portraitSrc: string | undefined, fallbackInitials: string | undefined] {
  return src && !portraitFailed ? [src, undefined] : [undefined, initials];
}

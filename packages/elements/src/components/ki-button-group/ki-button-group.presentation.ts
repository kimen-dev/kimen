const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

interface GroupButtonOptions<Variant extends string, Size extends string> {
  attached: boolean;
  first: boolean;
  firstSize?: Size | null | undefined;
  firstVariant?: Variant | null | undefined;
  size?: string | undefined;
}

export function groupButtonOverrides<Variant extends string, Size extends string>({
  attached,
  first,
  firstSize,
  firstVariant,
  size,
}: GroupButtonOptions<Variant, Size>): {
  size: Size | (typeof sizes)[number] | undefined;
  variant: Variant | 'secondary' | undefined;
} {
  const followFirst = attached && !first;
  const explicitSize = sizes.find((candidate) => candidate === size);
  return {
    size: explicitSize ?? (followFirst ? (firstSize ?? 'md') : undefined),
    variant: followFirst ? (firstVariant ?? 'secondary') : undefined,
  };
}

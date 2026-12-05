export function resolvePropDefaults<Props extends object, Key extends keyof Props>(
  props: Props,
  defaults: Required<Pick<Props, Key>>,
): Props & Required<Pick<Props, Key>> {
  const resolved = { ...props };
  for (const key of Object.keys(defaults) as Key[]) {
    resolved[key] = props[key] === undefined ? defaults[key] : props[key];
  }
  return resolved as Props & Required<Pick<Props, Key>>;
}

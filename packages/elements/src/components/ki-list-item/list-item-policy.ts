export function generatedListItemHref(
  option: boolean,
  authoredLink: boolean,
  hasControls: boolean,
  href: string | undefined,
): string | undefined {
  return !option && !authoredLink && !hasControls ? href?.trim() : undefined;
}

export function listItemHasConflict(
  option: boolean,
  authoredLink: boolean,
  href: string | undefined,
  controlCount: number,
  endControl: boolean,
): boolean {
  const destination = Boolean(href?.trim());
  return (
    controlCount > 1 ||
    (controlCount === 1 && (authoredLink || destination || option || !endControl)) ||
    (option && destination)
  );
}

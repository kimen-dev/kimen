/** Restore CSS paint syntax after the reference collector collapses separators. */
export function referencePaintSyntax(paint: string): string {
  return paint.replace(
    /^rgba\(([^,\s]+) ([^,\s]+) ([^,\s]+) ([^,\s]+)\)$/u,
    'rgba($1, $2, $3, $4)',
  );
}

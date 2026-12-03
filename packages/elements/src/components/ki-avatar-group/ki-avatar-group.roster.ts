export function avatarVisibleCount(memberCount: number, max: number | undefined): number {
  const cap = typeof max === 'number' ? max : Number(max);
  return Number.isInteger(cap) && cap > 0 ? Math.min(cap, memberCount) : memberCount;
}

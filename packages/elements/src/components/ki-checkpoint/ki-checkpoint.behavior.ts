export function restoreTarget(restorable: boolean, id: string): string {
  return restorable && id.trim() ? id : '';
}

const units = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export function formatFileSize(bytes: number | undefined, locale: string | undefined): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '';
  let index = Math.min(units.length - 1, Math.floor(Math.log10(Math.max(1, bytes)) / 3));
  if (index < units.length - 1 && bytes / 1000 ** index >= 999.95) index++;
  const value = formatter(locale, { maximumFractionDigits: 1 }).format(bytes / 1000 ** index);
  return `${value} ${units[index] ?? units[0]}`;
}

export function formatFileProgress(value: number, locale: string | undefined): string {
  return formatter(locale, { style: 'percent' }).format(value / 100);
}

function formatter(
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  try {
    return new Intl.NumberFormat(locale, options);
  } catch {
    return new Intl.NumberFormat(undefined, options);
  }
}

export function fileIcon(type: string, name: string): string {
  const format = ((type ? type.split('/').pop() : name.split('.').pop()) ?? '').toLowerCase();
  if (
    [
      'csv',
      'tsv',
      'xls',
      'xlsx',
      'vnd.ms-excel',
      'vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ].includes(format)
  )
    return 'table';
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(format))
    return 'image';
  if (type.startsWith('video/') || ['mp4', 'mov', 'webm'].includes(format)) return 'video';
  if (type.startsWith('audio/') || ['mp3', 'wav', 'ogg'].includes(format)) return 'music';
  if (type.startsWith('text/') || ['pdf', 'txt', 'md', 'markdown', 'doc', 'docx'].includes(format))
    return 'file-text';
  return 'file';
}

/** Empty MIME types leave format detection to the platform image decoder. */
export function isImageThumbnailType(type: unknown): boolean {
  return typeof type === 'string' && (type === '' || type.startsWith('image/'));
}

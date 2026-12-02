const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function setPaint(context: CanvasRenderingContext2D, color: string): void {
  context.fillStyle = '#000000';
  context.fillStyle = color;
  const first = context.fillStyle;
  context.fillStyle = '#ffffff';
  context.fillStyle = color;
  if (first !== context.fillStyle) throw new Error(`Invalid CSS paint "${color}"`);
}

function luminance(paint: string, backdrop: string, opacity: number): number {
  if (!context) throw new Error('Unable to sample SVG paint');
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  setPaint(context, backdrop);
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  setPaint(context, paint);
  context.fillRect(0, 0, 1, 1);
  const bytes = context.getImageData(0, 0, 1, 1).data;
  const linear = (index: number) => {
    const channel = (bytes[index] ?? 0) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

export function ratio(paint: string, backdrop: string, opacity: number): number {
  const a = luminance(paint, backdrop, opacity) + 0.05;
  const b = luminance(backdrop, backdrop, 1) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

export function paintedOver(paint: string, backdrop: string, opacity: number): string {
  luminance(paint, backdrop, opacity);
  if (!context) throw new Error('Unable to sample SVG paint');
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${String(red)}, ${String(green)}, ${String(blue)})`;
}

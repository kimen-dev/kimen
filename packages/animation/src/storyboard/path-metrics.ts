type Point = readonly [number, number];
type Segment = readonly [Point, Point, number];

// Flatten authored SVG paths only when a primitive needs their length or bounds.
export function pathMetrics(path: string): { start: Point; segments: readonly Segment[] } {
  const tokens = path.match(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/giu) ?? [];
  const segments: Segment[] = [];
  let point: Point = [0, 0];
  let start = point;
  let subpath = point;
  let command = '';
  let previous = '';
  let control = point;
  let index = 0;
  const number = () => {
    const value = Number(tokens[index++]);
    if (!Number.isFinite(value)) throw new Error('Invalid authored SVG path.');
    return value;
  };
  const line = (next: Point) => {
    segments.push([point, next, Math.hypot(next[0] - point[0], next[1] - point[1])]);
    point = next;
  };
  const steps = 32;
  while (index < tokens.length) {
    const token = tokens[index] ?? '';
    if (/^[a-z]$/iu.test(token)) {
      command = token;
      index += 1;
    }
    const from = point;
    const relative = command === command.toLowerCase();
    const [dx, dy] = relative ? from : [0, 0];
    const pair = (): Point => [number() + dx, number() + dy];
    const reflect = (): Point => [2 * from[0] - control[0], 2 * from[1] - control[1]];
    const operation = command.toUpperCase();
    switch (operation) {
      case 'M':
        point = pair();
        if (index <= 3) start = point;
        subpath = point;
        command = relative ? 'l' : 'L';
        break;
      case 'L':
        line(pair());
        break;
      case 'H':
        line([number() + dx, from[1]]);
        break;
      case 'V':
        line([from[0], number() + dy]);
        break;
      case 'Z':
        line(subpath);
        command = '';
        break;
      case 'S':
      case 'C': {
        const first =
          operation === 'C' ? pair() : 'CS'.includes(previous) && previous ? reflect() : from;
        control = pair();
        const to = pair();
        for (let step = 1; step <= steps; step += 1) {
          const t = step / steps;
          const u = 1 - t;
          const sample = (axis: 0 | 1) =>
            u ** 3 * from[axis] +
            3 * u ** 2 * t * first[axis] +
            3 * u * t ** 2 * control[axis] +
            t ** 3 * to[axis];
          line([sample(0), sample(1)]);
        }
        break;
      }
      case 'T':
      case 'Q': {
        control =
          operation === 'Q' ? pair() : 'QT'.includes(previous) && previous ? reflect() : from;
        const to = pair();
        for (let step = 1; step <= steps; step += 1) {
          const t = step / steps;
          const u = 1 - t;
          const sample = (axis: 0 | 1) =>
            u ** 2 * from[axis] + 2 * u * t * control[axis] + t ** 2 * to[axis];
          line([sample(0), sample(1)]);
        }
        break;
      }
      case 'A': {
        const rx = Math.abs(number());
        const ry = Math.abs(number());
        const rotation = number();
        const large = number() === 1;
        const sweep = number() === 1;
        const to = pair();
        for (const sample of arcPoints(from, to, rx, ry, rotation, large, sweep)) line(sample);
        line(to);
        break;
      }
      default:
        throw new Error(`Unsupported authored SVG path command "${command}".`);
    }
    previous = operation;
  }
  return { start, segments };
}

function* arcPoints(
  from: Point,
  to: Point,
  rx: number,
  ry: number,
  rotation: number,
  large: boolean,
  sweep: boolean,
): Generator<Point> {
  if (rx === 0 || ry === 0 || (from[0] === to[0] && from[1] === to[1])) return;
  const angle = (rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = (from[0] - to[0]) / 2;
  const dy = (from[1] - to[1]) / 2;
  const x = dx * cos + dy * sin;
  const y = -dx * sin + dy * cos;
  const scale = Math.max(1, Math.hypot(x / rx, y / ry));
  rx *= scale;
  ry *= scale;
  const length = (x / rx) ** 2 + (y / ry) ** 2;
  const sign = large === sweep ? -1 : 1;
  const factor = sign * Math.sqrt(Math.max(0, 1 / length - 1));
  const cx = (factor * rx * y) / ry;
  const cy = (-factor * ry * x) / rx;
  const centerX = cx * cos - cy * sin + (from[0] + to[0]) / 2;
  const centerY = cx * sin + cy * cos + (from[1] + to[1]) / 2;
  const start = Math.atan2((y - cy) / ry, (x - cx) / rx);
  const end = Math.atan2((-y - cy) / ry, (-x - cx) / rx);
  const turn = 2 * Math.PI;
  const magnitude = sweep ? (end - start + turn) % turn : (start - end + turn) % turn;
  const count = Math.ceil(32 * (magnitude / Math.PI));
  for (let index = 1; index < count; index += 1) {
    const theta = start + ((sweep ? 1 : -1) * magnitude * index) / count;
    const px = rx * Math.cos(theta);
    const py = ry * Math.sin(theta);
    yield [centerX + px * cos - py * sin, centerY + px * sin + py * cos];
  }
}

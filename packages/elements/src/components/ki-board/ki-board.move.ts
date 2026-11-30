export interface BoardPosition {
  column: string;
  index: number;
}

export interface BoardLane {
  id: string;
  cardIds: string[];
}

export function keyboardDestination(
  lanes: BoardLane[],
  id: string,
  current: BoardPosition,
  key: string,
  rtl: boolean,
): BoardPosition | undefined {
  const horizontal = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
  const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
  if (!horizontal && !vertical) return undefined;
  const laneIndex = lanes.findIndex((lane) => lane.id === current.column);
  const target = Math.max(0, Math.min(lanes.length - 1, laneIndex + horizontal * (rtl ? -1 : 1)));
  const lane = lanes[target];
  if (!lane) return undefined;
  const count = lane.cardIds.filter((card) => card !== id).length;
  return { column: lane.id, index: Math.max(0, Math.min(count, current.index + vertical)) };
}

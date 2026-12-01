export type SwipeAction = 'next' | 'prev' | 'dismiss' | null;

export function resolveSwipe(dx: number, dy: number, threshold = 60): SwipeAction {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax >= threshold && ax > ay) return dx < 0 ? 'next' : 'prev';
  if (dy >= threshold && ay > ax) return 'dismiss';
  return null;
}

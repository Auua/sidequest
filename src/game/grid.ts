export type Dir = 'up' | 'down' | 'left' | 'right'
export interface Pos { x: number; y: number }

const D: Record<Dir, Pos> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
}

export function stepTarget(pos: Pos, dir: Dir, blocked: (x: number, y: number) => boolean): Pos {
  const d = D[dir]
  const x = pos.x + d.x, y = pos.y + d.y
  return blocked(x, y) ? { x: pos.x, y: pos.y } : { x, y }
}

export function dirDelta(dir: Dir): Pos {
  return D[dir]
}

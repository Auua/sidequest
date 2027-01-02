import type { Pos } from './grid'

/** Where the player stands when placed at a door: the door tile if free, else the nearest free neighbour (below first). */
export function spawnTile(door: Pos, blocked: (x: number, y: number) => boolean): Pos {
  const candidates: Pos[] = [door, { x: door.x, y: door.y + 1 }, { x: door.x, y: door.y - 1 }, { x: door.x - 1, y: door.y }, { x: door.x + 1, y: door.y }]
  return candidates.find((p) => !blocked(p.x, p.y)) ?? door
}

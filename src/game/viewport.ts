/**
 * Smallest whole-number zoom at which a `mapW`×`mapH` world covers a `vw`×`vh` view in both directions.
 * Whole numbers keep pixel art crisp; covering (not fitting) leaves no empty strip, and the camera
 * follows the player along whichever axis overflows.
 */
export function coverZoom(vw: number, vh: number, mapW: number, mapH: number): number {
  if (!(vw > 0 && vh > 0 && mapW > 0 && mapH > 0)) return 1
  const need = Math.max(vw / mapW, vh / mapH)
  return Math.max(1, Math.ceil(need - 1e-6))
}

import { SAVE_KEY } from '../save/storage'

export const DEV_SAVE_KEY = 'sidequest-save-dev'

export type DevClock = { now: () => Date; saveKey: string; fixed: Date | null }

/**
 * Dev-only clock override: `?now=YYYY-MM-DD` fixes the game clock at 09:00 local on that date and switches to a
 * separate save, so day-skipping never touches the real save. Ignored outside dev and for anything but a real date.
 */
export function devClock(search: string, isDev: boolean): DevClock {
  const real: DevClock = { now: () => new Date(), saveKey: SAVE_KEY, fixed: null }
  if (!isDev) return real
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(new URLSearchParams(search).get('now') ?? '')
  if (!m) return real
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const fixed = new Date(y, mo - 1, d, 9, 0, 0)
  if (fixed.getFullYear() !== y || fixed.getMonth() !== mo - 1 || fixed.getDate() !== d) return real
  return { now: () => new Date(fixed), saveKey: DEV_SAVE_KEY, fixed }
}

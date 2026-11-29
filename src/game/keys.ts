export interface KeyInfo {
  tag?: string
  editable?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
}

const FORM_TAGS = new Set(['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT', 'A'])

/** True when the key event originates from an HTML control that needs its own key handling. */
export function isFormTarget(t: { tag?: string; editable?: boolean }): boolean {
  return !!t.editable || FORM_TAGS.has((t.tag ?? '').toUpperCase())
}

/** Should the game react to this key event at all? */
export function shouldHandleKey(uiOpen: boolean, e: KeyInfo): boolean {
  if (uiOpen) return false
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  return !isFormTarget(e)
}

/** Should the game preventDefault (e.g. stop arrows scrolling the page)? Same rule as handling. */
export const shouldPreventDefault = shouldHandleKey

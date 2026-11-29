import { describe, expect, it } from 'vitest'
import { isFormTarget, shouldHandleKey } from '../../src/game/keys'

describe('shouldHandleKey', () => {
  it('handles plain keys on the body when the UI is closed', () => {
    expect(shouldHandleKey(false, { tag: 'BODY' })).toBe(true)
    expect(shouldHandleKey(false, { tag: 'CANVAS' })).toBe(true)
  })
  it('ignores everything while the UI is open', () => {
    expect(shouldHandleKey(true, { tag: 'BODY' })).toBe(false)
  })
  it('leaves inputs, buttons, selects, textareas and contenteditable alone', () => {
    for (const tag of ['INPUT', 'button', 'TEXTAREA', 'SELECT']) expect(shouldHandleKey(false, { tag })).toBe(false)
    expect(shouldHandleKey(false, { tag: 'DIV', editable: true })).toBe(false)
    expect(isFormTarget({ tag: 'DIV' })).toBe(false)
  })
  it('ignores modified keys', () => {
    expect(shouldHandleKey(false, { tag: 'BODY', ctrlKey: true })).toBe(false)
    expect(shouldHandleKey(false, { tag: 'BODY', metaKey: true })).toBe(false)
    expect(shouldHandleKey(false, { tag: 'BODY', altKey: true })).toBe(false)
  })
})

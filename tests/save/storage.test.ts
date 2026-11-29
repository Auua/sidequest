import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clear, keys, set } from 'idb-keyval'
import { loadSave, writeSave } from '../../src/save/storage'

beforeEach(async () => {
  await clear()
})

describe('save storage', () => {
  it('loadSave on empty db returns default with furigana auto', async () => {
    const d = await loadSave()
    expect(d.version).toBe(1)
    expect(d.settings).toEqual({ furigana: 'auto', tts: false, profile: null, playerName: '' })
    expect(d.story.day).toBe(1)
    expect(d.srs).toEqual({})
  })
  it('write then load round-trips', async () => {
    const d = await loadSave()
    d.settings.playerName = 'アンナ'
    d.story.day = 3
    await writeSave(d)
    expect(await loadSave()).toEqual(d)
  })
  it('version 99 is backed up and default returned', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await set('sidequest-save', { version: 99, junk: true })
    const d = await loadSave()
    expect(d.version).toBe(1)
    const ks = (await keys()).map(String)
    expect(ks.filter((k) => k.startsWith('sidequest-save-backup-'))).toHaveLength(1)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})

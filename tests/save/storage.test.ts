import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clear, keys, set } from 'idb-keyval'
import { createEmptyCard } from 'ts-fsrs'
import { loadSave, StorageUnavailableError, writeSave, type SaveData } from '../../src/save/storage'

beforeEach(async () => {
  await clear()
})

describe('save storage', () => {
  it('different keys do not mix', async () => {
    const d = await loadSave()
    d.story.day = 4
    await writeSave(d, 'sidequest-save-dev')
    expect((await loadSave(undefined, 'sidequest-save')).story.day).toBe(1)
    expect((await loadSave(undefined, 'sidequest-save-dev')).story.day).toBe(4)
  })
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
  it('a save without news loads unchanged; a save with news round-trips', async () => {
    const d = await loadSave()
    await writeSave(d)
    expect(await loadSave()).toEqual(d)
    expect((await loadSave()).news).toBeUndefined()
    d.news = { '1': { read: true, picks: ['猫'] } }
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

  it.each([
    ['null', null],
    ['a string', 'garbage'],
    ['version 1 without story', { version: 1, srs: {}, settings: { furigana: 'auto', tts: false, profile: null, playerName: '' } }],
    ['a bad profile', { version: 1, story: {}, srs: {}, settings: { furigana: 'auto', tts: false, profile: 'x-y', playerName: '' } }],
    ['an srs item without a card', { version: 1, story: { day: 1, completedToday: [], taughtToday: [], flags: {}, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } }, srs: { 'word:水': { id: 'word:水' } }, settings: { furigana: 'auto', tts: false, profile: 'f-m', playerName: 'ハナ' } }],
  ])('a corrupt save (%s) is backed up and a fresh save returned (I5)', async (_, raw) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await set('sidequest-save', raw)
    const d = await loadSave()
    expect(d.settings.profile).toBeNull() // new-game screen
    expect(d.story.day).toBe(1)
    const ks = (await keys()).map(String).filter((k) => k.startsWith('sidequest-save-backup-'))
    expect(ks).toHaveLength(1)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('a valid save with SRS cards passes validation (I5)', async () => {
    const d = await loadSave()
    d.settings = { furigana: 'never', tts: true, profile: 'f-m', playerName: 'ハナ' }
    const card = createEmptyCard(new Date('2026-01-01T00:00:00Z'))
    const item: SaveData['srs'][string] = { id: 'word:水', kind: 'word', label: '水', reading: 'みず', meaning: 'water', example: { questId: 'q', text: { raw: '水', tokens: [] }, en: 'Water.' }, card }
    d.srs = { 'word:水': item }
    d.story.flags = { bought_pudding: true, n: 2, s: 'x' }
    await writeSave(d)
    expect(await loadSave()).toEqual(d)
    expect((await keys()).map(String).filter((k) => k.startsWith('sidequest-save-backup-'))).toHaveLength(0)
  })

  it('a Stage 1 save without practice fields loads unchanged and is not backed up', async () => {
    const d = await loadSave()
    d.story.day = 2
    await writeSave(d)
    const loaded = await loadSave()
    expect(loaded).toEqual(d)
    expect(loaded.practice).toBeUndefined()
    expect((await keys()).map(String).filter((k) => k.startsWith('sidequest-save-backup-'))).toHaveLength(0)
  })

  it('a save with practice round-trips', async () => {
    const d = await loadSave()
    d.practice = { 'grammar:g-x': { wrong: 2, hints: 1, last: '2026-11-30', questId: 'q', sentence: '大丈夫です。', en: "I'm fine." } }
    d.vaultExport = { at: '2026-11-30', lapses: { 'word:水': 1 } }
    await writeSave(d)
    expect(await loadSave()).toEqual(d)
    expect((await keys()).map(String).filter((k) => k.startsWith('sidequest-save-backup-'))).toHaveLength(0)
  })

  it('IndexedDB unavailable: loadSave throws StorageUnavailableError (I5)', async () => {
    await expect(loadSave(() => Promise.reject(new Error('blocked')))).rejects.toBeInstanceOf(StorageUnavailableError)
  })

  const withName = (playerName: string) => ({ version: 1, story: { day: 2, completedToday: [], taughtToday: [], flags: {}, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } }, srs: {}, settings: { furigana: 'auto', tts: false, profile: 'f-m', playerName } })
  it.each(['<b>x</b>', 'あいうえおかきくけ', 'anna', 'ハナ '])('invalid saved name %j is reset, progress kept', async (name) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await set('sidequest-save', withName(name))
    const d = await loadSave()
    expect(d.settings.playerName).toBe('')
    expect(d.settings.profile).toBe('f-m')
    expect(d.story.day).toBe(2)
    warn.mockRestore()
  })
  it.each(['', 'アンナ', 'あいうえおかきく'])('valid saved name %j is unchanged', async (name) => {
    await set('sidequest-save', withName(name))
    expect((await loadSave()).settings.playerName).toBe(name)
  })
})

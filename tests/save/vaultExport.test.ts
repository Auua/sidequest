import { describe, expect, it } from 'vitest'
import { defaultSave, type SaveData } from '../../src/save/storage'
import type { SrsItem } from '../../src/srs/srs'
import { buildVaultExport } from '../../src/save/vaultExport'

const NOW = new Date(2026, 10, 30, 9, 0, 0)
const card = (id: string, lapses: number): SrsItem =>
  ({
    id,
    kind: id.startsWith('grammar:') ? 'grammar' : 'word',
    label: id.split(':')[1]!,
    meaning: 'm',
    example: { questId: 'q', text: { raw: 'card sentence', tokens: [] }, en: 'card en' },
    card: { lapses, due: NOW, stability: 1, difficulty: 1, reps: 1, state: 2 },
  }) as unknown as SrsItem
const prac = (last: string, wrong = 1, hints = 0) => ({ wrong, hints, last, questId: 'q', sentence: 's', en: 'e' })

function save(over: Partial<SaveData>): SaveData {
  return { ...defaultSave(), ...over }
}

describe('buildVaultExport', () => {
  it('includes items practised since the last export, with their vault ids', () => {
    const s = save({
      srs: { 'grammar:te-form': card('grammar:te-form', 0) },
      practice: { 'grammar:te-form': prac('2026-11-29', 2, 1), 'word:水': prac('2026-11-20') },
      vaultExport: { at: '2026-11-25', lapses: {}, practice: { 'word:水': 1 } },
    })
    const r = buildVaultExport(s, { 'grammar:te-form': 'g-001' }, NOW)!
    expect(r.file).toMatchObject({ format: 'sidequest-vault-export', version: 1, exportedAt: '2026-11-30', since: '2026-11-25' })
    expect(r.file.items).toEqual([
      { teachId: 'grammar:te-form', vaultId: 'g-001', kind: 'grammar', label: 'te-form', sentence: 's', en: 'e', wrong: 2, hints: 1, lapses: 0 },
    ])
  })

  it('exports a practice-only word with lapses 0 and labels from the id', () => {
    const r = buildVaultExport(save({ practice: { 'word:水': prac('2026-11-29') } }), {}, NOW)!
    expect(r.file.since).toBeNull()
    expect(r.file.items[0]).toMatchObject({ teachId: 'word:水', kind: 'word', label: '水', lapses: 0 })
    expect(r.file.items[0]).not.toHaveProperty('vaultId')
  })

  it('includes a card whose lapses grew', () => {
    const s = save({ srs: { 'word:水': card('word:水', 3) }, vaultExport: { at: '2026-11-29', lapses: { 'word:水': 2 } } })
    const r = buildVaultExport(s, {}, NOW)!
    expect(r.file.items).toMatchObject([{ teachId: 'word:水', lapses: 3, wrong: 0, sentence: 'card sentence', en: 'card en' }])
  })

  it('excludes items unchanged since the last export', () => {
    const s = save({
      srs: { 'word:水': card('word:水', 1), 'word:火': card('word:火', 0) },
      practice: { 'word:水': prac('2026-11-25'), 'word:火': prac('2026-11-29') },
      vaultExport: { at: '2026-11-25', lapses: { 'word:水': 1 }, practice: { 'word:水': 1 } },
    })
    expect(buildVaultExport(s, {}, NOW)!.file.items.map((i) => i.teachId)).toEqual(['word:火'])
  })

  it('returns null when nothing is new', () => {
    const s = save({
      srs: { 'word:水': card('word:水', 1) },
      practice: { 'word:水': prac('2026-11-25') },
      vaultExport: { at: '2026-11-25', lapses: { 'word:水': 1 }, practice: { 'word:水': 1 } },
    })
    expect(buildVaultExport(s, {}, NOW)).toBeNull()
    expect(buildVaultExport(save({}), {}, NOW)).toBeNull()
  })

  it('a mistake made after an export on the same day is exported next time', () => {
    const s = save({ practice: { 'word:水': prac('2026-11-30', 1, 0) } })
    const first = buildVaultExport(s, {}, NOW)!
    s.vaultExport = first.next
    expect(buildVaultExport(s, {}, NOW)).toBeNull()
    s.practice!['word:水'] = prac('2026-11-30', 2, 1)
    expect(buildVaultExport(s, {}, NOW)!.file.items).toMatchObject([{ teachId: 'word:水', wrong: 2, hints: 1 }])
  })

  it('an older vaultExport without a practice snapshot still works', () => {
    const s = save({ practice: { 'word:水': prac('2026-11-29') }, vaultExport: { at: '2026-11-25', lapses: {} } })
    expect(buildVaultExport(s, {}, NOW)!.file.items).toHaveLength(1)
  })

  it("next.lapses snapshots every card's lapses", () => {
    const s = save({
      srs: { 'word:水': card('word:水', 2), 'word:火': card('word:火', 0) },
      practice: { 'word:水': prac('2026-11-29') },
    })
    expect(buildVaultExport(s, {}, NOW)!.next).toEqual({ at: '2026-11-30', lapses: { 'word:水': 2, 'word:火': 0 }, practice: { 'word:水': 1 } })
  })
})

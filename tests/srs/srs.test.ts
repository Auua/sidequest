import { describe, expect, it } from 'vitest'
import { Rating, State, createEmptyCard } from 'ts-fsrs'
import { Srs, type SrsItem } from '../../src/srs/srs'

const NOW = new Date('2026-01-01T00:00:00Z')
const item = (id: string): Omit<SrsItem, 'card'> => ({
  id,
  kind: 'word',
  label: id,
  meaning: 'm',
  example: { questId: 'q', text: { raw: 'x', tokens: [] }, en: 'x' },
})

describe('Srs', () => {
  it('add then add again returns false', () => {
    const s = new Srs({}, () => NOW)
    expect(s.add(item('a'))).toBe(true)
    expect(s.add(item('a'))).toBe(false)
    expect(s.has('a')).toBe(true)
  })
  it('new item is due now', () => {
    const s = new Srs({}, () => NOW)
    s.add(item('a'))
    expect(s.due(NOW).map((i) => i.id)).toEqual(['a'])
  })
  it('grade Good moves due into the future', () => {
    const s = new Srs({}, () => NOW)
    s.add(item('a'))
    s.grade('a', Rating.Good)
    expect(s.due(NOW)).toEqual([])
    expect(s.toJSON()['a']!.card.due.getTime()).toBeGreaterThan(NOW.getTime())
  })
  it('isKnown false for a new card; true for Review with stability 30', () => {
    const s = new Srs({}, () => NOW)
    s.add(item('a'))
    expect(s.isKnown('a')).toBe(false)
    const known = new Srs({ k: { ...item('k'), card: { ...createEmptyCard(NOW), state: State.Review, stability: 30 } } }, () => NOW)
    expect(known.isKnown('k')).toBe(true)
  })
  it('fromJSON revives dates', () => {
    const s = new Srs({}, () => NOW)
    s.add(item('a'))
    s.add(item('b'))
    s.grade('b', Rating.Good)
    const r = Srs.fromJSON(JSON.parse(JSON.stringify(s)))
    const later = new Date(NOW.getTime() + 365 * 86400000)
    expect(r.due(later).map((i) => i.id).sort()).toEqual(s.due(later).map((i) => i.id).sort())
    expect(r.due(NOW).map((i) => i.id)).toEqual(['a'])
    const c = r.toJSON()['b']!.card
    expect(c.due).toBeInstanceOf(Date)
    expect(c.last_review).toBeInstanceOf(Date)
  })
})

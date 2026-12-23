import { describe, it, expect } from 'vitest'
import { newStory, nextSlot, slotPlace, completeQuest, endDay, startSandbox, commitQuestResult } from '../../src/engine/story'
import type { CompiledDay } from '../../src/content/compiled'

const day = {
  slots: [
    { quest: 'q1', location: 'a', time: 'morning', profiles: ['f-m', 'm-m'] },
    { quest: 'q2', location: 'b', time: 'noon', profiles: ['f-m'] },
    { quest: 'q3', location: 'c', time: 'night', profiles: ['f-m', 'm-m'] },
    { review: true, location: 'd', time: 'night' },
  ],
} as unknown as CompiledDay

const id = (s: ReturnType<typeof nextSlot>) => (s && 'quest' in s ? s.quest : s && '#review')

describe('story', () => {
  it('nextSlot walks the slots in order, then review, then null', () => {
    let s = newStory()
    expect(id(nextSlot(s, day, 'f-m'))).toBe('q1')
    s = completeQuest(s, 'q1')
    expect(id(nextSlot(s, day, 'f-m'))).toBe('q2')
    s = completeQuest(completeQuest(s, 'q2'), 'q3')
    expect(nextSlot(s, day, 'f-m')).toMatchObject({ review: true })
    s = completeQuest(s, '#review')
    expect(nextSlot(s, day, 'f-m')).toBeNull()
  })
  it('skips quest slots excluding the profile', () => {
    const s = completeQuest(newStory(), 'q1')
    expect(id(nextSlot(s, day, 'm-m'))).toBe('q3')
  })
  it('a slot if skips the slot unless the flag condition holds (unset: equals fails, notEquals passes)', () => {
    const d = {
      slots: [
        { quest: 'a', location: 'away', away: 'jikka', time: '朝', profiles: ['f-m'], if: { flag: 'return_day', notEquals: 28 } },
        { quest: 'b', location: 'away', away: 'jikka', time: '昼', profiles: ['f-m'], if: { flag: 'return_day', equals: 28 } },
        { review: true, location: 'home', time: '夜' },
      ],
    } as unknown as CompiledDay
    const flags = (f: Record<string, number>) => ({ ...newStory(), flags: f })
    expect(id(nextSlot(newStory(), d, 'f-m'))).toBe('a')
    expect(id(nextSlot(flags({ return_day: 29 }), d, 'f-m'))).toBe('a')
    expect(id(nextSlot(flags({ return_day: 28 }), d, 'f-m'))).toBe('b')
    expect(id(nextSlot(completeQuest(newStory(), 'a'), d, 'f-m'))).toBe('#review')
    expect(nextSlot(completeQuest(flags({ return_day: 28 }), 'b'), d, 'f-m')).toMatchObject({ review: true })
  })
  it('slotPlace: a review takes the closest earlier away place', () => {
    const d = {
      slots: [
        { quest: 'a', location: 'away', away: 'jikka', time: '朝', profiles: ['f-m'] },
        { quest: 'b', location: 'away', away: 'shrine', time: '昼', profiles: ['f-m'] },
        { review: true, location: 'away', time: '夜' },
        { review: true, location: 'away', away: 'jikka', time: '夜' },
      ],
    } as unknown as CompiledDay
    expect(slotPlace(d, d.slots[2]!)).toBe('shrine')
    expect(slotPlace(d, d.slots[3]!)).toBe('jikka')
    expect(slotPlace(d, d.slots[0]!)).toBe('jikka')
  })
  it('null day gives null', () => {
    expect(nextSlot(newStory(), null, 'f-m')).toBeNull()
  })
  it('completeQuest is pure', () => {
    const s = newStory()
    completeQuest(s, 'q1')
    expect(s.completedToday).toEqual([])
  })
  it('endDay increments day and logs start snapshot', () => {
    let s = newStory()
    s = { ...s, flags: { a: 1 } }
    s = completeQuest(s, 'q1')
    s = { ...s, flags: { a: 1, late: true }, taughtToday: ['w'] }
    const e = endDay(s)
    expect(e.day).toBe(2)
    expect(e.dayLog[0]!.quests).toEqual(['q1'])
    expect(e.dayLog[0]!.startSnapshot.flags).toEqual({})
    expect(e.completedToday).toEqual([])
    expect(e.taughtToday).toEqual([])
    expect(e.dayStart.flags).toEqual({ a: 1, late: true })
    expect(s.day).toBe(1)
  })
  it('sandbox never leaks', () => {
    let main = newStory()
    main = { ...main, flags: { a: 1 } }
    main = endDay(completeQuest(main, 'q1'))
    const sb = startSandbox(main, 1)
    expect(sb.flags).toEqual({})
    expect(sb.completedToday).toEqual([])
    expect(sb.dayLog).toEqual([])
    const working = { ...sb, flags: { a: 2 }, relationships: { partner: 5 }, taughtToday: ['w'], completedToday: [] }
    const before = JSON.parse(JSON.stringify(main))
    const out = commitQuestResult(main, working, 'q1', true)
    expect(out).toEqual(before)
    const real = commitQuestResult(main, working, 'q1', false)
    expect(real.flags).toEqual({ a: 2 })
    expect(real.relationships).toEqual({ partner: 5 })
    expect(real.taughtToday).toEqual(['w'])
    expect(real.completedToday).toEqual(['q1'])
    expect(real.dayLog).toEqual(main.dayLog)
    expect(main).toEqual(before)
  })
})

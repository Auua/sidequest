import type { CompiledDay } from '../content/compiled'
import type { Profile } from '../content/schema'
export type FlagValue = boolean | number | string

type Snapshot = { flags: Record<string, FlagValue>; relationships: Record<string, number> }

export type DayLogEntry = {
  day: number
  quests: string[]
  startSnapshot: Snapshot
}

export type StoryState = {
  day: number
  completedToday: string[]
  taughtToday: string[]
  flags: Record<string, FlagValue>
  relationships: Record<string, number>
  dayLog: DayLogEntry[]
  /** Flags/relationships at the start of the current day. */
  dayStart: Snapshot
}

export type Slot = CompiledDay['slots'][number]

const snap = (x: Snapshot): Snapshot => ({ flags: { ...x.flags }, relationships: { ...x.relationships } })

export function newStory(): StoryState {
  return {
    day: 1,
    completedToday: [],
    taughtToday: [],
    flags: {},
    relationships: {},
    dayLog: [],
    dayStart: { flags: {}, relationships: {} },
  }
}

/** A slot's `if` against the story flags: an unset flag fails `equals` and passes `notEquals`. */
export function slotRuns(slot: Slot, flags: Record<string, FlagValue>): boolean {
  const c = 'if' in slot ? slot.if : undefined
  if (!c) return true
  return c.notEquals !== undefined ? flags[c.flag] !== c.notEquals : flags[c.flag] === c.equals
}

/** No-walk slot: it starts from the 続ける button, not from a door in the town. */
export const isNoWalk = (slot: Slot): boolean => slot.location === 'away'

/** The place a no-walk slot happens at: its own `away`, else (a review) that of the closest earlier slot that has one. */
export function slotPlace(day: CompiledDay, slot: Slot): string | undefined {
  if ('away' in slot && slot.away) return slot.away
  for (let i = day.slots.indexOf(slot) - 1; i >= 0; i--) {
    const s = day.slots[i]!
    if ('away' in s && s.away) return s.away
  }
  return undefined
}

export function nextSlot(s: StoryState, day: CompiledDay | null, profile: Profile): Slot | null {
  if (!day) return null
  for (const slot of day.slots) {
    if ('review' in slot) {
      if (!s.completedToday.includes('#review')) return slot
    } else if (slot.profiles.includes(profile) && slotRuns(slot, s.flags) && !s.completedToday.includes(slot.quest)) return slot
  }
  return null
}

export function completeQuest(s: StoryState, questId: string): StoryState {
  return { ...s, completedToday: [...s.completedToday, questId] }
}

export function endDay(s: StoryState): StoryState {
  return {
    ...s,
    day: s.day + 1,
    dayLog: [...s.dayLog, { day: s.day, quests: [...s.completedToday], startSnapshot: snap(s.dayStart) }],
    completedToday: [],
    taughtToday: [],
    dayStart: snap(s),
  }
}

export function startSandbox(s: StoryState, day: number): StoryState {
  const entry = s.dayLog.find((e) => e.day === day)
  const start = snap(entry ? entry.startSnapshot : s.dayStart)
  return { ...s, day, completedToday: [], taughtToday: [], dayLog: [], flags: start.flags, relationships: start.relationships, dayStart: snap(start) }
}

export function commitQuestResult(main: StoryState, working: StoryState, questId: string, sandbox: boolean): StoryState {
  if (sandbox) return main
  const done = working.completedToday.includes(questId) ? working.completedToday : [...working.completedToday, questId]
  return {
    ...main,
    flags: { ...working.flags },
    relationships: { ...working.relationships },
    taughtToday: [...working.taughtToday],
    completedToday: [...done],
  }
}

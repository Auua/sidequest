export type FlagValue = boolean | number | string

export type DayLogEntry = {
  day: number
  quests: string[]
  startSnapshot: { flags: Record<string, FlagValue>; relationships: Record<string, number> }
}

export type StoryState = {
  day: number
  completedToday: string[]
  taughtToday: string[]
  flags: Record<string, FlagValue>
  relationships: Record<string, number>
  dayLog: DayLogEntry[]
}

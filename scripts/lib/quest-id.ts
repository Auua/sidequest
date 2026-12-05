// Quest ids look like `day1-konbini`; news items are `news-day4` (the same pattern). Checked before an id is used in a file path.
export const QUEST_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const isQuestId = (s: unknown): s is string => typeof s === 'string' && QUEST_ID_RE.test(s)

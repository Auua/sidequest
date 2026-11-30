import { describe, expect, it } from 'vitest'
import { isQuestId } from '../../scripts/lib/quest-id'

describe('isQuestId', () => {
  it.each(['day1-konbini', 'a', 'day2-office-2'])('accepts %s', (id) => expect(isQuestId(id)).toBe(true))
  it.each(['../x', 'a/b', 'Day1', '', 'a..b', '-a', 'a-', 'a--b', 'a b', 'a\\b', 'a\n'])('rejects %j', (id) => expect(isQuestId(id)).toBe(false))
  it('rejects non-strings', () => expect(isQuestId(undefined)).toBe(false))
})

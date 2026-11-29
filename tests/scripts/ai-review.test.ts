import { describe, expect, it } from 'vitest'
import { buildRequest, DEFAULT_MODEL, describeError, findingsMarkdown, isRetryable, parseEnv, parseFindings, reviewConfig } from '../../scripts/lib/ai-review'

describe('ai-review: env', () => {
  it('parses KEY=value lines, comments, quotes and export', () => {
    const env = parseEnv('# comment\nGEMINI_API_KEY=abc123\n\nexport GEMINI_MODEL="gemini-x"\nOTHER = \'q v\'\nTRAIL=val # note\nnot a line\r\n')
    expect(env).toEqual({ GEMINI_API_KEY: 'abc123', GEMINI_MODEL: 'gemini-x', OTHER: 'q v', TRAIL: 'val' })
  })

  it('defaults the model, lets the process env win, and requires a key', () => {
    expect(reviewConfig({ GEMINI_API_KEY: 'k' })).toEqual({ apiKey: 'k', model: DEFAULT_MODEL })
    expect(reviewConfig({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'm1' }, { GEMINI_MODEL: 'm2' })).toEqual({ apiKey: 'k', model: 'm2' })
    expect(() => reviewConfig({}, {})).toThrow(/GEMINI_API_KEY/)
  })
})

describe('ai-review: request', () => {
  it('sends REVIEWING.md as the system instruction and the quest table as the prompt, asking for JSON', () => {
    const r = buildRequest('gemini-flash-latest', '# Reviewer prompt', '| node | ... |\n')
    expect(r.model).toBe('gemini-flash-latest')
    expect(r.config.systemInstruction).toBe('# Reviewer prompt')
    expect(r.config.responseMimeType).toBe('application/json')
    expect(r.contents.startsWith('| node | ... |')).toBe(true)
    expect(r.contents).toMatch(/JSON array only/)
  })
})

describe('ai-review: findings', () => {
  it('parses a JSON array, also inside a code fence', () => {
    const f = [{ node: 'greet', problem: 'p', fix: 'f' }]
    expect(parseFindings(JSON.stringify(f))).toEqual(f)
    expect(parseFindings('```json\n' + JSON.stringify(f) + '\n```')).toEqual(f)
    expect(parseFindings('[]')).toEqual([])
  })

  it('rejects non-arrays and malformed findings', () => {
    expect(() => parseFindings('{"node":"x"}')).toThrow(/array/)
    expect(() => parseFindings('[{"node":"x","problem":1,"fix":"y"}]')).toThrow(/finding 0/)
    expect(() => parseFindings('not json')).toThrow()
  })

  it('renders a markdown table with model, date and an empty Decisions section, escaping pipes and newlines', () => {
    const md = findingsMarkdown('day1-morning', 'gemini-flash-latest', '2026-11-29', [{ node: 'a|b', problem: 'line1\nline2', fix: 'x' }])
    expect(md).toContain('# AI cross-check: day1-morning')
    expect(md).toContain('model: gemini-flash-latest · date: 2026-11-29')
    expect(md).toContain('| 1 | a\\|b | line1<br>line2 | x |')
    expect(md).toContain('## Decisions')
    expect(findingsMarkdown('q', 'm', 'd', [])).toContain('(none)')
  })
})

describe('ai-review: errors', () => {
  it('explains quota, auth and network errors without leaking details', () => {
    expect(describeError({ status: 429, message: 'RESOURCE_EXHAUSTED' })).toMatch(/quota/)
    expect(describeError({ status: 403, message: 'denied' })).toMatch(/API key/)
    expect(describeError(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }))).toMatch(/Network error.*ENOTFOUND/)
    expect(isRetryable({ status: 429 })).toBe(true)
    expect(isRetryable({ status: 400 })).toBe(false)
    expect(isRetryable(new TypeError('fetch failed'))).toBe(true)
  })
})

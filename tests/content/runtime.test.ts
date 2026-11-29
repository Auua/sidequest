import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadDay, loadGrammarDict, loadQuest } from '../../src/content/runtime'

const respond = (body: string, status: number, type: string) => vi.stubGlobal('fetch', async () => new Response(body, { status, headers: { 'content-type': type } }))

afterEach(() => vi.unstubAllGlobals())

describe('content runtime loaders', () => {
  it('loadDay gives null for a 404 and for the dev server HTML fallback', async () => {
    respond('nope', 404, 'text/plain')
    expect(await loadDay(1)).toBeNull()
    respond('<!doctype html>', 200, 'text/html')
    expect(await loadDay(1)).toBeNull()
  })
  it('loadDay parses JSON and requests content/days/day<N>.json', async () => {
    const f = vi.fn(async (_u: string) => new Response('{"day":3,"title":"x","slots":[]}', { status: 200, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', f)
    expect((await loadDay(3))?.day).toBe(3)
    expect(f.mock.calls[0]![0]).toBe('/content/days/day3.json')
  })
  it('server errors and missing quests throw; a missing grammar dict is empty', async () => {
    respond('boom', 500, 'text/plain')
    await expect(loadDay(1)).rejects.toThrow('500')
    respond('nope', 404, 'text/plain')
    await expect(loadQuest('x', 'f-m')).rejects.toThrow('quests/x/f-m.json')
    expect(await loadGrammarDict()).toEqual({})
  })
})

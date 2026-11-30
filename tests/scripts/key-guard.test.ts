import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))

describe('Gemini key never ships to the browser', () => {
  it('no file under src/ mentions GEMINI or @google/genai', () => {
    const bad = walk('src').filter((f) => /GEMINI|@google\/genai/i.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('vite config does not widen envPrefix beyond VITE_', () => {
    const cfg = readFileSync('vite.config.ts', 'utf8')
    expect(cfg).not.toMatch(/envPrefix/)
    expect(cfg).not.toMatch(/GEMINI/i)
  })
})

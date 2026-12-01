import { z } from 'zod'
import type { VaultExport, VaultExportItem } from '../../src/save/vaultExport'
import type { VaultIndex, VaultStatus } from './vault'

export type MergeAction =
  | { kind: 'mistake-note'; path: string; content: string; recurring: boolean }
  | { kind: 'status'; path: string; from: VaultStatus; to: 'shaky' }
  | { kind: 'confidence'; path: string; from: number; to: number }
  | { kind: 'skip'; path: string; reason: string }

export const MISTAKE_DIR = 'Japanese/90 Paivakirja/Virheet'

const ExportSchema = z.object({
  format: z.literal('sidequest-vault-export'),
  version: z.literal(1),
  exportedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  since: z.string().nullable(),
  items: z.array(
    z.object({
      teachId: z.string(),
      vaultId: z.string().optional(),
      kind: z.enum(['word', 'grammar']),
      label: z.string(),
      sentence: z.string(),
      en: z.string(),
      wrong: z.number(),
      hints: z.number(),
      lapses: z.number(),
    }),
  ),
})

/** Parses and validates an export file's text; throws an Error with a short message on any problem. */
export function parseExport(text: string): VaultExport {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('export file is not valid JSON')
  }
  const r = ExportSchema.safeParse(raw)
  if (!r.success) {
    const i = r.error.issues[0]
    throw new Error(`not a sidequest vault export: ${i ? `${i.path.join('.') || 'file'}: ${i.message}` : 'invalid'}`)
  }
  return r.data
}

const STATUSES: readonly string[] = ['new', 'learning', 'shaky', 'known']
const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim()
const q = (s: string): string => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

/** A vault-relative path that stays inside the vault. */
const safePath = (p: string): boolean => !p.startsWith('/') && !/(^|\/)\.\.(\/|$)/.test(p) && !p.includes('\0')

const FENCE = /^---[ \t]*$/

type Frontmatter = { lines: string[]; start: number } | { problem: string }

/** The frontmatter lines (between the first two `---` lines) of an LF file, or the reason it cannot be edited. */
function frontmatter(text: string): Frontmatter {
  if (text.includes('\r')) return { problem: 'CRLF line endings' }
  const lines = text.split('\n')
  if (!FENCE.test(lines[0]!)) return { problem: 'no frontmatter' }
  const end = lines.findIndex((l, i) => i > 0 && FENCE.test(l))
  if (end < 0) return { problem: 'no frontmatter' }
  return { lines, start: end }
}

type Field = { index: number; value: string }
function field(fm: { lines: string[]; start: number }, key: string): Field | null {
  for (let i = 1; i < fm.start; i++) {
    const m = new RegExp(`^${key}:[ \\t]*(.*?)[ \\t]*$`).exec(fm.lines[i]!)
    if (m) return { index: i, value: m[1]!.replace(/^(["'])(.*)\1$/, '$2') }
  }
  return null
}

/** Replaces only the value on the `key:` frontmatter line, keeping the key, spacing and quotes; null when the line is absent. */
export function setField(text: string, key: string, value: string): string | null {
  const fm = frontmatter(text)
  if ('problem' in fm) return null
  const f = field(fm, key)
  if (!f) return null
  const line = fm.lines[f.index]!
  const m = new RegExp(`^(${key}:[ \\t]*)(["']?)(.*?)\\2([ \\t]*)$`).exec(line)
  if (!m) return null
  fm.lines[f.index] = `${m[1]}${m[2]}${value}${m[2]}${m[4]}`
  return fm.lines.join('\n')
}

export function mistakeNote(exp: VaultExport, it: VaultExportItem, vaultId: string, recurring: boolean): string {
  return [
    '---',
    'type: mistake',
    `date: ${exp.exportedAt}`,
    `topic: ${q(`[[${vaultId}]]`)}`,
    'cause: sidequest',
    `recurring: ${recurring}`,
    'fixed: false',
    `created: ${exp.exportedAt}`,
    'tags: [mistake, sidequest]',
    '---',
    '',
    '## Mitä kirjoitin/sanoin',
    '',
    `> ❌ (sidequest: ${it.wrong} wrong, ${it.hints} hints, ${it.lapses} lapses — ${oneLine(it.label)})`,
    '',
    '## Oikein',
    '',
    `> ⭕ ${oneLine(it.sentence)}`,
    `> ${oneLine(it.en)}`,
    '',
    '## Miksi meni väärin',
    '',
    '',
    '## Muistisääntö',
    '',
    '',
    '## Kortit',
    '',
    '#flashcards/mistake',
    '',
  ].join('\n')
}

/**
 * Plans the vault edits for an export. Reads notes through `read` (null = missing) and lists a vault-relative folder through `list`.
 * An item whose mistake note already exists is skipped entirely, so a second merge of the same export plans nothing but skips.
 */
export function planMerge(
  exp: VaultExport,
  vault: VaultIndex,
  _vaultDir: string,
  read: (path: string) => string | null,
  list: (dir: string) => string[] = () => [],
): MergeAction[] {
  const out: MergeAction[] = []
  const planned = new Set<string>()
  const folder = list(MISTAKE_DIR)
  for (const it of exp.items) {
    const where = it.vaultId ?? it.teachId
    if (!it.vaultId) {
      out.push({ kind: 'skip', path: where, reason: 'no vault id' })
      continue
    }
    const rec = (it.kind === 'grammar' ? vault.grammar : vault.words).get(it.vaultId)
    if (!rec) {
      out.push({ kind: 'skip', path: where, reason: `not in the vault ${it.kind} index` })
      continue
    }
    if (!safePath(rec.path)) {
      out.push({ kind: 'skip', path: rec.path, reason: 'unsafe path' })
      continue
    }
    const notePath = `${MISTAKE_DIR}/${exp.exportedAt} ${it.vaultId}.md`
    if (!safePath(notePath) || it.vaultId.includes('/')) {
      out.push({ kind: 'skip', path: where, reason: 'unsafe vault id' })
      continue
    }
    if (planned.has(notePath) || read(notePath) !== null) {
      out.push({ kind: 'skip', path: notePath, reason: 'already merged' })
      continue
    }
    planned.add(notePath)
    const own = `${exp.exportedAt} ${it.vaultId}.md`
    const recurring = folder.some((f) => f !== own && /^\d{4}-\d{2}-\d{2} (.+)\.md$/.exec(f)?.[1] === it.vaultId)
    out.push({ kind: 'mistake-note', path: notePath, content: mistakeNote(exp, it, it.vaultId, recurring), recurring })

    const text = read(rec.path)
    if (text === null) {
      out.push({ kind: 'skip', path: rec.path, reason: 'note not found' })
      continue
    }
    const fm = frontmatter(text)
    if ('problem' in fm) {
      out.push({ kind: 'skip', path: rec.path, reason: fm.problem })
      continue
    }
    const st = field(fm, 'status')
    if (!st) {
      out.push({ kind: 'skip', path: rec.path, reason: 'no status line' })
      continue
    }
    if (!STATUSES.includes(st.value)) {
      out.push({ kind: 'skip', path: rec.path, reason: `unknown status "${st.value}"` })
      continue
    }
    const status = st.value as VaultStatus
    if (status === 'new' || status === 'learning') {
      out.push({ kind: 'status', path: rec.path, from: status, to: 'shaky' })
    } else if (status === 'known') {
      const c = field(fm, 'confidence')
      const n = c ? Number(c.value) : NaN
      if (!c || !Number.isInteger(n)) out.push({ kind: 'skip', path: rec.path, reason: 'no confidence line' })
      else if (n > 1) out.push({ kind: 'confidence', path: rec.path, from: n, to: n - 1 })
    }
  }
  return out
}

export type Outcome = { action: MergeAction; result: 'applied' } | { action: MergeAction; result: 'skipped' | 'failed'; reason: string }

/** What a dry run reports: every planned action as it would turn out, skips included, in the same shape as `applyMerge`. */
export const planOutcomes = (actions: MergeAction[]): Outcome[] =>
  actions.map((a): Outcome => (a.kind === 'skip' ? { action: a, result: 'skipped', reason: a.reason } : { action: a, result: 'applied' }))

const failReason = (e: unknown): string => {
  const code = (e as { code?: unknown } | null)?.code
  return typeof code === 'string' ? `write failed (${code})` : 'write failed'
}

/**
 * Carries out the planned actions, one outcome per action. A mistake note is written exclusively and never overwritten; a status or confidence
 * edit only happens when the line still holds the planned value. A failing write is reported for that action and the rest continue.
 */
export function applyMerge(
  actions: MergeAction[],
  _vaultDir: string,
  write: (path: string, content: string, flag?: 'wx') => void,
  read: (path: string) => string | null,
): Outcome[] {
  return actions.map((a): Outcome => {
    if (a.kind === 'skip') return planOutcomes([a])[0]!
    try {
      if (a.kind === 'mistake-note') {
        write(a.path, a.content, 'wx')
        return { action: a, result: 'applied' }
      }
      const text = read(a.path)
      const key = a.kind === 'status' ? 'status' : 'confidence'
      const fm = text === null ? null : frontmatter(text)
      const cur = fm && !('problem' in fm) ? field(fm, key) : null
      if (text === null || !cur || cur.value !== String(a.from)) return { action: a, result: 'skipped', reason: `${key} line changed or missing` }
      const next = setField(text, key, String(a.to))
      if (next === null) return { action: a, result: 'skipped', reason: `${key} line not editable` }
      write(a.path, next)
      return { action: a, result: 'applied' }
    } catch (e) {
      if ((e as { code?: unknown } | null)?.code === 'EEXIST') return { action: a, result: 'skipped', reason: 'already merged' }
      return { action: a, result: 'failed', reason: failReason(e) }
    }
  })
}

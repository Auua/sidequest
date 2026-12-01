import type { SaveData } from './storage'

export type VaultExportItem = {
  teachId: string
  vaultId?: string
  kind: 'word' | 'grammar'
  label: string
  sentence: string
  en: string
  wrong: number
  hints: number
  lapses: number
}
export type VaultExport = { format: 'sidequest-vault-export'; version: 1; exportedAt: string; since: string | null; items: VaultExportItem[] }

const pad = (n: number): string => String(n).padStart(2, '0')
/** Local calendar date, the same format as `practice.last`. */
export const localDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const vaultExportFileName = (exportedAt: string): string => `sidequest-vault-export-${exportedAt}.json`

/**
 * What changed since the last export: items with more wrong answers or hints than at the last export, or whose card lapses grew. Null when nothing
 * qualifies. `next` is the new `save.vaultExport` (date and every card's lapses) to store once the file is saved.
 */
export function buildVaultExport(
  save: SaveData,
  links: Record<string, string>,
  now: Date,
): { file: VaultExport; next: NonNullable<SaveData['vaultExport']> } | null {
  const prev = save.vaultExport
  const practice = save.practice ?? {}
  const items: VaultExportItem[] = []
  for (const id of new Set([...Object.keys(practice), ...Object.keys(save.srs)])) {
    const p = practice[id]
    const card = save.srs[id]
    const lapses = card?.card.lapses ?? 0
    const practised = p !== undefined && p.wrong + p.hints > (prev?.practice?.[id] ?? 0)
    if (!practised && lapses <= (prev?.lapses[id] ?? 0)) continue
    const colon = id.indexOf(':')
    const kind = card?.kind ?? (id.slice(0, colon) === 'grammar' ? 'grammar' : 'word')
    const vaultId = links[id]
    items.push({
      teachId: id,
      ...(vaultId !== undefined ? { vaultId } : {}),
      kind,
      label: card?.label ?? id.slice(colon + 1),
      sentence: p?.sentence ?? card?.example.text.raw ?? '',
      en: p?.en ?? card?.example.en ?? '',
      wrong: p?.wrong ?? 0,
      hints: p?.hints ?? 0,
      lapses,
    })
  }
  if (items.length === 0) return null
  const at = localDate(now)
  const lapses = Object.fromEntries(Object.values(save.srs).map((i) => [i.id, i.card.lapses]))
  return {
    file: { format: 'sidequest-vault-export', version: 1, exportedAt: at, since: prev?.at ?? null, items },
    next: { at, lapses, practice: Object.fromEntries(Object.entries(practice).map(([id, p]) => [id, p.wrong + p.hints])) },
  }
}

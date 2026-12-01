// Ranks vault grammar notes worth turning into quests: shaky first, then learning (weakest first), then new.
import type { ContentBuild } from './pipeline'
import type { VaultIndex, VaultStatus } from './vault'

export type GrammarSuggestion = { id: string; ja: string; status: VaultStatus; confidence?: number; jlpt?: string; linked: boolean; quests: number }

const RANK: Partial<Record<VaultStatus, number>> = { shaky: 0, learning: 1, new: 2 }

export function suggestGrammar(vault: VaultIndex, use: Map<string, number>, opts: { jlpt: string[]; limit: number }): GrammarSuggestion[] {
  const rows: GrammarSuggestion[] = []
  for (const g of vault.grammar.values()) {
    if (RANK[g.status] === undefined || !g.jlpt || !opts.jlpt.includes(g.jlpt)) continue
    const quests = use.get(g.id) ?? 0
    rows.push({ id: g.id, ja: g.ja, status: g.status, confidence: g.confidence, jlpt: g.jlpt, linked: use.has(g.id), quests })
  }
  const conf = (r: GrammarSuggestion) => r.confidence ?? Infinity
  const level = (r: GrammarSuggestion) => opts.jlpt.indexOf(r.jlpt ?? '')
  rows.sort((a, b) => RANK[a.status]! - RANK[b.status]! || conf(a) - conf(b) || level(a) - level(b) || a.ja.localeCompare(b.ja))
  return rows.slice(0, opts.limit)
}

/** Vault grammar id to the ids of the quests that teach a linked note; linked notes no quest uses map to an empty set. */
export function vaultGrammarUsage(build: Pick<ContentBuild, 'quests' | 'vaultLinks'>): Map<string, Set<string>> {
  const use = new Map<string, Set<string>>()
  for (const q of build.quests) {
    const ids = new Set([...q.byProfile.values()].flatMap((r) => Object.values(r.quest.nodes).flatMap((n) => ('teachIds' in n ? n.teachIds : []))))
    for (const id of ids) {
      const vid = id.startsWith('grammar:') ? build.vaultLinks[id] : undefined
      if (!vid) continue
      if (!use.has(vid)) use.set(vid, new Set())
      use.get(vid)!.add(q.src.id)
    }
  }
  for (const [gid, vid] of Object.entries(build.vaultLinks)) if (gid.startsWith('grammar:') && !use.has(vid)) use.set(vid, new Set())
  return use
}

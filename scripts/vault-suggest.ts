// npm run vault-suggest [--jlpt N5,N4] [--limit 20]: vault grammar worth writing a quest for.
import { buildContent, loadVaultForBuild } from './lib/pipeline'
import { suggestGrammar } from './lib/suggest'

const arg = (name: string, def: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : def
}
const vault = loadVaultForBuild()
if (!vault) process.exit(1)
const limit = Number(arg('limit', '20'))
if (!Number.isInteger(limit) || limit < 1) {
  console.error('--limit must be a positive integer')
  process.exit(1)
}
const jlpt = arg('jlpt', 'N5,N4').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)

const build = await buildContent(undefined, undefined, vault)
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
const counts = new Map([...use].map(([k, v]) => [k, v.size]))

for (const r of suggestGrammar(vault, counts, { jlpt, limit })) {
  console.log(`${r.ja} · ${r.status} · ${r.jlpt ?? '-'} · ${r.linked ? 'linked' : 'unlinked'} · ${r.quests} quests`)
}

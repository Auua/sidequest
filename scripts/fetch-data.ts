import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const RAW = 'data/raw'
const API = 'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest'
const TATOEBA = 'https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences.tsv.bz2'

type Release = { assets: { name: string; browser_download_url: string }[] }

async function download(url: string, dest: string): Promise<void> {
  console.log(`downloading ${url}`)
  const res = await fetch(url, { headers: { 'User-Agent': 'sidequest-fetch-data' } })
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`)
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
}

async function fetchZipJson(asset: { name: string; browser_download_url: string }, out: string): Promise<void> {
  const zip = join(RAW, asset.name)
  await download(asset.browser_download_url, zip)
  const tmp = join(RAW, `unzip-${asset.name}`)
  mkdirSync(tmp, { recursive: true })
  execFileSync('unzip', ['-o', zip, '-d', tmp], { stdio: 'inherit' })
  const json = readdirSync(tmp).find((f) => f.endsWith('.json'))
  if (!json) throw new Error(`no .json inside ${asset.name}`)
  execFileSync('mv', [join(tmp, json), out])
  rmSync(tmp, { recursive: true, force: true })
  rmSync(zip, { force: true })
}

async function main(): Promise<void> {
  mkdirSync(RAW, { recursive: true })
  const jm = join(RAW, 'jmdict-eng.json')
  const kd = join(RAW, 'kanjidic2-en.json')
  const tt = join(RAW, 'jpn_sentences.tsv')

  if (!existsSync(jm) || !existsSync(kd)) {
    const res = await fetch(API, { headers: { 'User-Agent': 'sidequest-fetch-data', Accept: 'application/vnd.github+json' } })
    if (!res.ok) throw new Error(`GET ${API} failed: ${res.status}`)
    const rel = (await res.json()) as Release
    if (!existsSync(jm)) {
      const a = rel.assets.find((x) => /^jmdict-eng-\d.*\.json\.zip$/.test(x.name))
      if (!a) throw new Error('jmdict-eng asset not found')
      await fetchZipJson(a, jm)
    }
    if (!existsSync(kd)) {
      const a = rel.assets.find((x) => /^kanjidic2-en-.*\.json\.zip$/.test(x.name))
      if (!a) throw new Error('kanjidic2-en asset not found')
      await fetchZipJson(a, kd)
    }
  } else {
    console.log('skip jmdict/kanjidic (exist)')
  }

  if (!existsSync(tt)) {
    const bz = `${tt}.bz2`
    await download(TATOEBA, bz)
    execFileSync('bunzip2', ['-f', bz], { stdio: 'inherit' })
  } else {
    console.log('skip tatoeba (exists)')
  }
  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

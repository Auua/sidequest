import { BODY_REGIONS } from '../content/schema'

export type RegionLabel = { label: string; reading: string }

const SINGLE: Record<string, RegionLabel> = {
  head: { label: '頭', reading: 'あたま' },
  face: { label: '顔', reading: 'かお' },
  nose: { label: '鼻', reading: 'はな' },
  mouth: { label: '口', reading: 'くち' },
  neck: { label: '首', reading: 'くび' },
  throat: { label: '喉', reading: 'のど' },
  chest: { label: '胸', reading: 'むね' },
  stomach: { label: 'お腹', reading: 'おなか' },
  back: { label: '背中', reading: 'せなか' },
  'lower-back': { label: '腰', reading: 'こし' },
  buttocks: { label: 'お尻', reading: 'おしり' },
}
const SIDED: Record<string, RegionLabel> = {
  eye: { label: '目', reading: 'め' },
  ear: { label: '耳', reading: 'みみ' },
  shoulder: { label: '肩', reading: 'かた' },
  arm: { label: '腕', reading: 'うで' },
  elbow: { label: '肘', reading: 'ひじ' },
  wrist: { label: '手首', reading: 'てくび' },
  hand: { label: '手', reading: 'て' },
  thigh: { label: '太もも', reading: 'ふともも' },
  knee: { label: '膝', reading: 'ひざ' },
  shin: { label: 'すね', reading: 'すね' },
  calf: { label: 'ふくらはぎ', reading: 'ふくらはぎ' },
  ankle: { label: '足首', reading: 'あしくび' },
  heel: { label: 'かかと', reading: 'かかと' },
  foot: { label: '足', reading: 'あし' },
}

/** Japanese labels (with readings) for every body region; `-r`/`-l` are the character's own right/left. */
export const REGION_LABELS: Record<string, RegionLabel> = (() => {
  const out: Record<string, RegionLabel> = { ...SINGLE }
  for (const [k, v] of Object.entries(SIDED)) {
    out[`${k}-r`] = { label: '右' + v.label, reading: 'みぎ' + v.reading }
    out[`${k}-l`] = { label: '左' + v.label, reading: 'ひだり' + v.reading }
  }
  for (const id of BODY_REGIONS) if (!out[id]) throw new Error(`No label for body region ${id}`)
  return out
})()

/** `<ruby>` for a label; shared leading/trailing kana stay outside the furigana (お腹 → お + 腹[なか]). */
export function renderRegionLabel(id: string): HTMLElement {
  const wrap = document.createElement('span')
  wrap.className = 'region-label'
  const l = REGION_LABELS[id]
  if (!l) {
    wrap.textContent = id
    return wrap
  }
  const a = [...l.label]
  const b = [...l.reading]
  let pre = 0
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++
  let suf = 0
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++
  const mid = a.slice(pre, a.length - suf).join('')
  wrap.append(document.createTextNode(a.slice(0, pre).join('')))
  if (mid) {
    const r = document.createElement('ruby')
    r.append(document.createTextNode(mid))
    const rt = document.createElement('rt')
    rt.textContent = b.slice(pre, b.length - suf).join('')
    r.append(rt)
    wrap.append(r)
  }
  wrap.append(document.createTextNode(a.slice(a.length - suf).join('')))
  return wrap
}

/** Parse one of our own static body SVGs and wire a click / Enter / Space handler per `data-region` element (focusable). */
export function renderBodyMap(svgText: string, onPick: (region: string) => void): SVGSVGElement {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml')
  const svg = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement
  svg.classList.add('body-map')
  for (const el of svg.querySelectorAll<SVGElement>('[data-region]')) {
    const region = el.dataset['region'] ?? ''
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', REGION_LABELS[region]?.label ?? region)
    el.setAttribute('tabindex', '0')
    el.addEventListener('click', () => onPick(region))
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      onPick(region)
    })
  }
  return svg
}

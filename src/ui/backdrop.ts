// The away-scene backdrop: one full-screen image behind the dialogue, inside the HTML layer.

/** Shows the place's backdrop in `root` (replacing any current one); null removes it. */
export function showBackdrop(root: HTMLElement, placeId: string | null): void {
  const current = root.querySelector<HTMLElement>(':scope > .backdrop')
  if (current?.dataset.place === placeId) return
  current?.remove()
  if (placeId === null) return
  const el = root.ownerDocument.createElement('div')
  el.className = 'backdrop'
  el.dataset.place = placeId
  el.style.backgroundImage = `url("${import.meta.env.BASE_URL}backdrops/${placeId}.svg")`
  root.prepend(el)
}

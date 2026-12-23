export interface BusEvents {
  interact: { location: string }
  'ui-open': void
  'ui-close': void
  markers: { active: string | null }
  /** Place the player at this location's door (a slot with `spawn`). */
  teleport: { location: string }
  /** TownScene finished create(); the app re-sends markers it may have emitted earlier. */
  'town-ready': void
}
type Handler<T> = (payload: T) => void

export class Bus {
  private handlers = new Map<keyof BusEvents, Set<Handler<never>>>()
  on<K extends keyof BusEvents>(ev: K, fn: Handler<BusEvents[K]>): void {
    let s = this.handlers.get(ev)
    if (!s) this.handlers.set(ev, (s = new Set()))
    s.add(fn as Handler<never>)
  }
  off<K extends keyof BusEvents>(ev: K, fn: Handler<BusEvents[K]>): void {
    this.handlers.get(ev)?.delete(fn as Handler<never>)
  }
  emit<K extends keyof BusEvents>(ev: K, ...args: BusEvents[K] extends void ? [] : [BusEvents[K]]): void {
    for (const fn of [...(this.handlers.get(ev) ?? [])]) (fn as Handler<unknown>)(args[0])
  }
}

export const bus = new Bus()

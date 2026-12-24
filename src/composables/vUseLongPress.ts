import { TEXT_FIELD } from './vUseContextMenu'

export const LONG_PRESS_MS = 400
export const LONG_PRESS_SLOP = 10

// How long after the release the browser may still send the click of that same touch.
const CLICK_WAIT_MS = 400

export interface LongPressOptions {
  /** The press has lasted long enough: true if something takes it. */
  lift: (target: Element, x: number, y: number) => boolean
  /** Released without moving. */
  commit: () => void
  /** Moved or interrupted after lifting. */
  drop: () => void
}

interface Press {
  id: number
  target: Element
  x: number
  y: number
  state: 'waiting' | 'lifted' | 'dropped' | 'refused'
}

/**
 * Press and hold with a finger, told apart from a tap and from a scroll. It has its own timing
 * instead of the browser's `contextmenu`, which changes from one phone to another. The handlers go
 * on the document in the capture phase, to stop the native menu and the click of a taken press.
 */
export function vUseLongPress({ lift, commit, drop }: LongPressOptions) {
  let press: Press | null = null
  let liftTimer: ReturnType<typeof setTimeout> | undefined
  let clickTimer: ReturnType<typeof setTimeout> | undefined
  let swallowClick = false

  function forgetClick() {
    clearTimeout(clickTimer)
    swallowClick = false
  }

  function tryLift() {
    clearTimeout(liftTimer)
    if (press?.state !== 'waiting') return
    press.state = lift(press.target, press.x, press.y) ? 'lifted' : 'refused'
    if (press.state === 'lifted') navigator.vibrate?.(10)
  }

  // The finger is no longer pressing in place, but it may still be down.
  function interrupt() {
    clearTimeout(liftTimer)
    if (press?.state === 'lifted') {
      press.state = 'dropped'
      drop()
    } else if (press?.state === 'waiting') {
      press = null
    }
  }

  function pointerdown(event: PointerEvent) {
    if (!event.isPrimary) {
      interrupt()
      return
    }
    forgetClick()
    interrupt()
    press = null
    const target = event.target as Element | null
    if (event.pointerType !== 'touch' || !target || target.closest(TEXT_FIELD)) return
    press = { id: event.pointerId, target, x: event.clientX, y: event.clientY, state: 'waiting' }
    liftTimer = setTimeout(tryLift, LONG_PRESS_MS)
  }

  function pointermove(event: PointerEvent) {
    if (!press || event.pointerId !== press.id) return
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP) interrupt()
  }

  function pointerup(event: PointerEvent) {
    if (!press || event.pointerId !== press.id) return
    clearTimeout(liftTimer)
    const { state } = press
    press = null
    if (state !== 'lifted' && state !== 'dropped') return
    swallowClick = true
    clickTimer = setTimeout(forgetClick, CLICK_WAIT_MS)
    if (state === 'lifted') commit()
  }

  function pointercancel(event: PointerEvent) {
    if (!press || event.pointerId !== press.id) return
    interrupt()
    press = null
  }

  function contextmenu(event: MouseEvent) {
    // The gesture's own event, sent by `lift`, has to reach whoever shows the menu.
    if (!event.isTrusted) return
    // Some phones are set to a shorter press than ours.
    tryLift()
    if (press?.state !== 'lifted' && press?.state !== 'dropped') return
    event.preventDefault()
    event.stopPropagation()
  }

  function click(event: MouseEvent) {
    if (!swallowClick) return
    forgetClick()
    event.preventDefault()
    event.stopPropagation()
  }

  return { pointerdown, pointermove, pointerup, pointercancel, contextmenu, click }
}

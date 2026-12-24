import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LONG_PRESS_MS, vUseLongPress } from './vUseLongPress'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function pointer(options: Partial<PointerEvent> & { inTextField?: boolean } = {}): PointerEvent {
  const { inTextField = false, ...rest } = options
  return {
    pointerId: 1,
    pointerType: 'touch',
    isPrimary: true,
    clientX: 100,
    clientY: 200,
    target: { closest: () => (inTextField ? {} : null) },
    ...rest,
  } as unknown as PointerEvent
}

function mouse(isTrusted = true) {
  const event = { isTrusted, preventDefault: vi.fn(), stopPropagation: vi.fn() }
  return event as typeof event & MouseEvent
}

function setup(taken = true) {
  const options = { lift: vi.fn(() => taken), commit: vi.fn(), drop: vi.fn() }
  return { ...options, press: vUseLongPress(options) }
}

function expectSwallowed(event: ReturnType<typeof mouse>, times = 1) {
  expect(event.preventDefault).toHaveBeenCalledTimes(times)
  expect(event.stopPropagation).toHaveBeenCalledTimes(times)
}

describe('vUseLongPress', () => {
  it('lifts after 400 ms and commits on release', () => {
    const { press, lift, commit } = setup()
    const down = pointer()
    press.pointerdown(down)
    vi.advanceTimersByTime(399)
    expect(lift).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(lift).toHaveBeenCalledExactlyOnceWith(down.target, 100, 200)
    expect(commit).not.toHaveBeenCalled()
    press.pointerup(pointer())
    expect(commit).toHaveBeenCalledOnce()
  })

  it('is a tap when released earlier', () => {
    const { press, lift, commit } = setup()
    press.pointerdown(pointer())
    press.pointerup(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).not.toHaveBeenCalled()
    expect(commit).not.toHaveBeenCalled()
    const click = mouse()
    press.click(click)
    expectSwallowed(click, 0)
  })

  it('ignores the mouse', () => {
    const { press, lift } = setup()
    press.pointerdown(pointer({ pointerType: 'mouse' }))
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).not.toHaveBeenCalled()
  })

  it('leaves text fields to the browser', () => {
    const { press, lift } = setup()
    press.pointerdown(pointer({ inTextField: true }))
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).not.toHaveBeenCalled()
  })

  it('is a scroll when it moves over 10 px first', () => {
    const { press, lift } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(200)
    press.pointermove(pointer({ clientY: 211 }))
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).not.toHaveBeenCalled()
  })

  it('stays a press within 10 px', () => {
    const { press, lift } = setup()
    press.pointerdown(pointer())
    press.pointermove(pointer({ clientY: 209 }))
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).toHaveBeenCalledOnce()
  })

  it('drops when it moves after lifting', () => {
    const { press, commit, drop } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    press.pointermove(pointer({ clientX: 120 }))
    press.pointermove(pointer({ clientX: 140 }))
    press.pointerup(pointer({ clientX: 140 }))
    expect(drop).toHaveBeenCalledOnce()
    expect(commit).not.toHaveBeenCalled()
  })

  it('drops when the browser takes the touch over', () => {
    const { press, commit, drop } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    press.pointercancel(pointer())
    press.pointerup(pointer())
    expect(drop).toHaveBeenCalledOnce()
    expect(commit).not.toHaveBeenCalled()
  })

  it('swallows the click that follows a taken press', () => {
    const { press } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    press.pointerup(pointer())
    const click = mouse()
    press.click(click)
    expectSwallowed(click)
    const next = mouse()
    press.click(next)
    expectSwallowed(next, 0)
  })

  it('swallows the click of a press that moved after lifting', () => {
    const { press } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    press.pointermove(pointer({ clientX: 112 }))
    press.pointerup(pointer({ clientX: 112 }))
    const click = mouse()
    press.click(click)
    expectSwallowed(click)
  })

  it('stops waiting for the click after 400 ms or at the next touch', () => {
    const { press } = setup()
    const hold = () => {
      press.pointerdown(pointer())
      vi.advanceTimersByTime(LONG_PRESS_MS)
      press.pointerup(pointer())
    }
    hold()
    vi.advanceTimersByTime(400)
    const late = mouse()
    press.click(late)
    expectSwallowed(late, 0)

    hold()
    press.pointerdown(pointer())
    press.pointerup(pointer())
    const tap = mouse()
    press.click(tap)
    expectSwallowed(tap, 0)
  })

  it('swallows the native menu only when the press was taken', () => {
    const taken = setup()
    taken.press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    const swallowed = mouse()
    taken.press.contextmenu(swallowed)
    expectSwallowed(swallowed)

    const refused = setup(false)
    refused.press.pointerdown(pointer())
    vi.advanceTimersByTime(LONG_PRESS_MS)
    const native = mouse()
    refused.press.contextmenu(native)
    expectSwallowed(native, 0)
    refused.press.pointerup(pointer())
    expect(refused.commit).not.toHaveBeenCalled()
  })

  it('lifts early when the native menu comes first', () => {
    const { press, lift, commit } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(300)
    const native = mouse()
    press.contextmenu(native)
    expectSwallowed(native)
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).toHaveBeenCalledOnce()
    press.pointerup(pointer())
    expect(commit).toHaveBeenCalledOnce()
  })

  it('lets through the menu event of the gesture itself and the right click', () => {
    const { press } = setup()
    const rightClick = mouse()
    press.contextmenu(rightClick)
    expectSwallowed(rightClick, 0)
    press.pointerdown(pointer())
    const own = mouse(false)
    press.contextmenu(own)
    expectSwallowed(own, 0)
  })

  it('leaves a second finger alone', () => {
    const { press, lift } = setup()
    press.pointerdown(pointer())
    vi.advanceTimersByTime(200)
    press.pointerdown(pointer({ pointerId: 2, isPrimary: false }))
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(lift).not.toHaveBeenCalled()
  })
})

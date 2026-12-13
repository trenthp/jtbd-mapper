// At most one update per animation frame, without adding a frame of lag.
//
// The first value pushed in a frame is applied immediately (so whatever it
// drives is redrawn in the same frame as the pointer move that caused it);
// later values in the same frame are coalesced and the latest is applied at
// the next frame. Pointer events usually arrive once per frame, so in
// practice almost every update is applied immediately.

export interface FrameThrottle<T> {
  push: (value: T) => void
  /** Apply a coalesced value now, if one is waiting. */
  flush: () => void
  /** Drop any waiting value and stop the frame timer. */
  cancel: () => void
}

type Schedule = (cb: () => void) => number
type Unschedule = (id: number) => void

export function createFrameThrottle<T>(
  apply: (value: T) => void,
  schedule: Schedule = cb => requestAnimationFrame(cb),
  unschedule: Unschedule = id => cancelAnimationFrame(id),
): FrameThrottle<T> {
  let frame: number | null = null
  let pending: { value: T } | null = null

  const tick = () => {
    frame = null
    if (!pending) return
    const { value } = pending
    pending = null
    apply(value)
    // Keep this frame "used" so a push later in it is coalesced again
    frame = schedule(tick)
  }

  return {
    push(value) {
      if (frame === null) {
        apply(value)
        frame = schedule(tick)
      } else {
        pending = { value }
      }
    },
    flush() {
      if (!pending) return
      const { value } = pending
      pending = null
      apply(value)
    },
    cancel() {
      if (frame !== null) unschedule(frame)
      frame = null
      pending = null
    },
  }
}

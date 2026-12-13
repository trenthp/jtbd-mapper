import { describe, it, expect } from 'vitest'
import { createFrameThrottle } from './frameThrottle'

/** A manual animation-frame scheduler. */
function frames() {
  let next = 1
  const queue = new Map<number, () => void>()
  return {
    schedule: (cb: () => void) => { const id = next++; queue.set(id, cb); return id },
    unschedule: (id: number) => { queue.delete(id) },
    tick: () => { const cbs = Array.from(queue.values()); queue.clear(); cbs.forEach(cb => cb()) },
    get pending() { return queue.size },
  }
}

describe('createFrameThrottle', () => {
  it('applies the first value of a frame immediately', () => {
    const f = frames()
    const applied: number[] = []
    const t = createFrameThrottle<number>(v => applied.push(v), f.schedule, f.unschedule)
    t.push(1)
    expect(applied).toEqual([1])
  })

  it('coalesces further values in the same frame and applies the latest next frame', () => {
    const f = frames()
    const applied: number[] = []
    const t = createFrameThrottle<number>(v => applied.push(v), f.schedule, f.unschedule)
    t.push(1)
    t.push(2)
    t.push(3)
    expect(applied).toEqual([1])
    f.tick()
    expect(applied).toEqual([1, 3])
    // That frame is used too: another push waits for the next one
    t.push(4)
    expect(applied).toEqual([1, 3])
    f.tick()
    expect(applied).toEqual([1, 3, 4])
  })

  it('goes idle after a quiet frame, so the next push is immediate again', () => {
    const f = frames()
    const applied: number[] = []
    const t = createFrameThrottle<number>(v => applied.push(v), f.schedule, f.unschedule)
    t.push(1)
    f.tick()
    expect(f.pending).toBe(0)
    t.push(2)
    expect(applied).toEqual([1, 2])
  })

  it('cancel drops the waiting value; flush applies it now', () => {
    const f = frames()
    const applied: number[] = []
    const t = createFrameThrottle<number>(v => applied.push(v), f.schedule, f.unschedule)
    t.push(1)
    t.push(2)
    t.flush()
    expect(applied).toEqual([1, 2])
    t.push(3)
    t.cancel()
    f.tick()
    expect(applied).toEqual([1, 2])
    expect(f.pending).toBe(0)
  })
})

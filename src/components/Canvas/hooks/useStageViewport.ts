import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import Konva from 'konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { fitToEntities } from '@/lib/canvas/geometry'
import { Viewport } from '@/lib/types'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 3
/** Wheel zoom is applied immediately and committed once the wheel goes quiet. */
const WHEEL_COMMIT_DELAY = 150

const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z))

/** Stage transform that zooms by `factor` keeping `screenPoint` fixed. */
function zoomedAround(stage: Konva.Stage, factor: number, screenPoint: { x: number; y: number }) {
  const oldScale = stage.scaleX()
  const scale = clampZoom(oldScale * factor)
  const world = { x: (screenPoint.x - stage.x()) / oldScale, y: (screenPoint.y - stage.y()) / oldScale }
  return { scale, x: screenPoint.x - world.x * scale, y: screenPoint.y - world.y * scale }
}

/**
 * Owns the Konva stage ref and its transform. Pan, pinch, wheel and animated
 * zoom move the stage directly; the persisted viewport in the canvas store is
 * written only when a gesture or animation ends, so nothing in React
 * re-renders per frame. Anything drawn relative to the view (the grid) reads
 * the stage transform when it is drawn.
 */
export function useStageViewport(width: number, height: number) {
  const stageRef = useRef<Konva.Stage>(null)
  const tween = useRef<Konva.Tween | null>(null)
  const setViewport = useCanvasStore(s => s.setViewport)

  const commit = useCallback(() => {
    const stage = stageRef.current
    if (stage) setViewport({ x: stage.x(), y: stage.y(), zoom: stage.scaleX() })
  }, [setViewport])

  const stopTween = useCallback(() => {
    tween.current?.pause()
    tween.current?.destroy()
    tween.current = null
  }, [])

  // Animate the stage to a new transform and commit it to the store when done.
  const animateTo = useCallback((scale: number, pos: { x: number; y: number }, duration: number, easing = Konva.Easings.EaseOut) => {
    const stage = stageRef.current
    if (!stage) return
    stopTween()
    tween.current = new Konva.Tween({
      node: stage,
      duration,
      easing,
      scaleX: scale,
      scaleY: scale,
      x: pos.x,
      y: pos.y,
      onFinish: () => { tween.current = null; commit() },
    })
    tween.current.play()
  }, [commit, stopTween])

  const zoomAround = useCallback((factor: number, screenPoint: { x: number; y: number }, duration = 0.2) => {
    const stage = stageRef.current
    if (!stage) return
    const t = zoomedAround(stage, factor, screenPoint)
    animateTo(t.scale, { x: t.x, y: t.y }, duration)
  }, [animateTo])

  const zoomIn = useCallback(() => zoomAround(1.2, { x: width / 2, y: height / 2 }), [zoomAround, width, height])
  const zoomOut = useCallback(() => zoomAround(1 / 1.2, { x: width / 2, y: height / 2 }), [zoomAround, width, height])

  const zoomToFit = useCallback((entities: Array<{ positionX: number; positionY: number }>) => {
    const fit = fitToEntities(entities, width, height)
    if (fit) animateTo(fit.scale, { x: fit.x, y: fit.y }, 0.5, Konva.Easings.EaseInOut)
  }, [animateTo, width, height])

  // Apply the persisted viewport on mount and whenever it changes elsewhere
  // (panTo, project switch) by more than a rounding error. Subscribed rather
  // than selected so that committing a gesture doesn't re-render the canvas.
  useLayoutEffect(() => {
    const apply = (viewport: Viewport) => {
      const stage = stageRef.current
      if (!stage) return
      const pos = stage.position()
      if (
        Math.abs(stage.scaleX() - viewport.zoom) > 0.001 ||
        Math.abs(pos.x - viewport.x) > 1 ||
        Math.abs(pos.y - viewport.y) > 1
      ) {
        stopTween()
        stage.scale({ x: viewport.zoom, y: viewport.zoom })
        stage.position({ x: viewport.x, y: viewport.y })
        stage.batchDraw()
      }
    }
    apply(useCanvasStore.getState().viewport)
    return useCanvasStore.subscribe((state, prev) => {
      if (state.viewport !== prev.viewport) apply(state.viewport)
    })
  }, [stopTween])

  useEffect(() => stopTween, [stopTween])

  // Wheel zoom around the pointer: immediate, committed when the wheel stops
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault()
      const pointer = stage.getPointerPosition()
      if (!pointer) return
      stopTween()
      const t = zoomedAround(stage, e.evt.deltaY < 0 ? 1.08 : 1 / 1.08, pointer)
      stage.scale({ x: t.scale, y: t.scale })
      stage.position({ x: t.x, y: t.y })
      stage.batchDraw()
      clearTimeout(timer)
      timer = setTimeout(commit, WHEEL_COMMIT_DELAY)
    }
    stage.on('wheel', handleWheel)
    return () => {
      stage.off('wheel', handleWheel)
      clearTimeout(timer)
    }
  }, [commit, stopTween])

  const handleStageDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    // Card drags bubble their dragend up to the stage; only a pan counts here
    if (e.target === stageRef.current) commit()
  }, [commit])

  // ---- pinch zoom (touch) ----
  // Native listeners rather than Konva's: Konva stops firing touchmove while
  // a drag is in progress, so a pinch that begins with one finger panning
  // would stall. The stage is transformed directly while pinching and the
  // store is updated once, when the pinch ends.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const el = stage.container()
    let pinch: { dist: number; center: { x: number; y: number } } | null = null

    const measure = (touches: TouchList) => {
      const rect = el.getBoundingClientRect()
      const p1 = { x: touches[0].clientX - rect.left, y: touches[0].clientY - rect.top }
      const p2 = { x: touches[1].clientX - rect.left, y: touches[1].clientY - rect.top }
      return {
        center: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
        dist: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
      }
    }

    // A second finger cancels whatever the first one started (stage pan or
    // entity drag), including drags that haven't passed the drag threshold yet.
    const stopDrags = () => {
      Konva.DD._dragElements.forEach(elem => elem.node.stopDrag())
    }

    const onStart = (e: TouchEvent) => {
      if (e.touches.length < 2) return
      e.preventDefault()
      stopDrags()
      stopTween()
      pinch = measure(e.touches)
    }

    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length < 2) return
      e.preventDefault()
      stopDrags()
      const { center, dist } = measure(e.touches)
      const oldScale = stage.scaleX()
      const newScale = clampZoom(oldScale * (dist / pinch.dist))
      // Keep the world point under the previous centre fixed, then follow the centre's movement
      const world = {
        x: (pinch.center.x - stage.x()) / oldScale,
        y: (pinch.center.y - stage.y()) / oldScale,
      }
      stage.scale({ x: newScale, y: newScale })
      stage.position({ x: center.x - world.x * newScale, y: center.y - world.y * newScale })
      stage.batchDraw()
      pinch = { center, dist }
    }

    const onEnd = (e: TouchEvent) => {
      if (!pinch || e.touches.length >= 2) return
      pinch = null
      commit()
    }

    const opts = { capture: true, passive: false }
    el.addEventListener('touchstart', onStart, opts)
    el.addEventListener('touchmove', onMove, opts)
    el.addEventListener('touchend', onEnd, opts)
    el.addEventListener('touchcancel', onEnd, opts)
    return () => {
      el.removeEventListener('touchstart', onStart, opts)
      el.removeEventListener('touchmove', onMove, opts)
      el.removeEventListener('touchend', onEnd, opts)
      el.removeEventListener('touchcancel', onEnd, opts)
    }
  }, [commit, stopTween])

  return { stageRef, zoomIn, zoomOut, zoomToFit, handleStageDragEnd }
}

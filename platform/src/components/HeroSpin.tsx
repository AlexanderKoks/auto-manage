'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Turntable for the home hero: frames of one car from evenly spaced angles.
 * Turns slowly by itself (cross-fading between frames), follows drag / swipe and arrow keys,
 * stops for prefers-reduced-motion and while the tab is hidden.
 */
export function HeroSpin({ frames, alt, hint }: { frames: string[]; alt: string; hint: string }) {
  const n = frames.length
  // start on the second frame: with the demo car that is the front three-quarter view
  const [pos, setPos] = useState(n > 1 ? 1 : 0) // fractional frame index
  const [loaded, setLoaded] = useState(false)
  const drag = useRef<{ x: number; start: number } | null>(null)
  const auto = useRef(true)

  // Preload every frame before the first turn, so it never shows a half-loaded image.
  useEffect(() => {
    let left = n
    frames.forEach((src) => {
      const img = new Image()
      img.onload = img.onerror = () => {
        if (--left === 0) setLoaded(true)
      }
      img.src = src
    })
  }, [frames, n])

  useEffect(() => {
    if (!loaded || n < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100)
      last = now
      // one frame every 1.1 s: a full turn of 8 frames takes about 9 s
      if (auto.current && !document.hidden) setPos((p) => (p + dt / 1100) % n)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [loaded, n])

  const wrap = (p: number) => ((p % n) + n) % n
  const i = Math.floor(pos)
  const j = (i + 1) % n
  // ease the cross-fade so most of the time one clean frame is shown
  const f = pos - i
  const mix = f < 0.6 ? 0 : (f - 0.6) / 0.4

  return (
    <div
      className="spin"
      role="img"
      aria-label={alt}
      tabIndex={0}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, start: pos }
        auto.current = false
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!drag.current) return
        // 70px of drag = one frame; drag right turns the car to the right
        setPos(wrap(drag.current.start - (e.clientX - drag.current.x) / 70))
      }}
      onPointerUp={() => {
        drag.current = null
        setPos((p) => Math.round(p) % n)
        setTimeout(() => (auto.current = true), 2500)
      }}
      onPointerCancel={() => {
        drag.current = null
        auto.current = true
      }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        auto.current = false
        setPos((p) => wrap(Math.round(p) + (e.key === 'ArrowRight' ? -1 : 1)))
      }}
      onBlur={() => (auto.current = true)}
    >
      <div className="stage" aria-hidden="true" />
      {frames.map((src, k) => (
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          width={1400}
          height={573}
          fetchPriority={k === 0 ? 'high' : 'low'}
          style={{ opacity: k === i ? 1 - mix : k === j ? mix : 0 }}
        />
      ))}
      <span className="spin-hint">{hint}</span>
    </div>
  )
}

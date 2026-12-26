'use client'

import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ShopDict } from '@/i18n/shop'
import { CallButton } from '../CallButton'
import { buildGraph, hashOf, isPoint, kidsOf, nodeFromHash, parentOf, POINT_SERVICE, SYMPTOMS, trail, type NodeId } from './nodes'
import type { Inset, Pin, Shop } from './scene'

export type ShopService = { title: string; summary: string; price: string; time: string; includes: string[]; signs: string[]; href: string }
type Props = {
  /** Published services by slug */
  services: Record<string, ShopService>
  t: ShopDict
  labels: { price: string; time: string; includes: string; signs: string; call: string }
  contacts: { phone: string; tel: string | null }
}

const NARROW = 700
/** Label position relative to its point, in pixels at full size. */
const LABEL: Record<Exclude<NodeId, 'shop'>, [number, number]> = {
  lift: [40, 125], hood: [40, -150], booth: [0, -150],
  oil: [-150, -150], ac: [-190, -40], engine: [150, -190], scan: [0, -130],
  brakes: [-150, -110], gearbox: [-40, 110], paint: [90, -150], bumper: [-190, 60],
}
/** Where the usual place would cover another label on a phone. */
const LABEL_NARROW: Partial<typeof LABEL> = { scan: [0, 150] }

/**
 * The auto shop from the inside: point at a bay, click, and the camera flies to the hood, the wheel or the paint booth.
 * A picture is shown first; three.js and the scene load when the section is near the screen.
 * Without WebGL the picture and the buttons stay, and the list of services under the section has everything.
 */
export function ServiceShop({ services, t, labels, contacts }: Props) {
  const graph = useMemo(() => buildGraph(Object.keys(services)), [services])
  const [node, setNode] = useState<NodeId>('shop')
  const [hot, setHot] = useState<NodeId | null>(null)
  const [state, setState] = useState<'idle' | 'ready' | 'off'>('idle')
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const lines = useRef<SVGSVGElement>(null)
  const tags = useRef(new Map<NodeId, HTMLButtonElement>())
  const shop = useRef<Shop | null>(null)
  const current = useRef<NodeId>('shop')
  const pins = useRef<Pin[]>([])

  const inset = useCallback((id: NodeId): Inset => {
    const w = root.current?.clientWidth ?? 0
    const p = panel.current
    if (!isPoint(id) || !p) return { right: 0, bottom: 0 }
    return w < NARROW ? { right: 0, bottom: p.offsetHeight } : { right: p.offsetWidth, bottom: 0 }
  }, [])

  const go = useCallback(
    (id: NodeId, focus = true) => {
      current.current = id
      setNode(id)
      setHot(null)
      shop.current?.go(id, inset(id))
      window.history.replaceState(window.history.state, '', id === 'shop' ? window.location.pathname + window.location.search : hashOf(id))
      // the pressed label goes away with its level: keep the focus inside the section, so that Escape and Tab work
      if (focus) requestAnimationFrame(() => (isPoint(id) ? close.current : root.current)?.focus({ preventScroll: true }))
    },
    [inset],
  )

  /** Called on every drawn frame: moves the labels without going through React. */
  const place = useCallback((next: Pin[]) => {
    pins.current = next
    const box = root.current
    if (!box) return
    const W = box.clientWidth
    const H = box.clientHeight
    const scale = W < NARROW ? 0.62 : Math.min(1, H / 760)
    let svg = ''
    for (const [id, el] of tags.current) {
      const pin = next.find((p) => p.id === id)
      el.style.visibility = pin ? 'visible' : 'hidden'
      if (!pin || id === 'shop') continue
      const { offsetWidth: w, offsetHeight: h } = el
      const free = current.current === 'shop' && W < NARROW // on a phone the shop is wider than the screen
      const [dx, dy] = (W < NARROW && LABEL_NARROW[id]) || LABEL[id]
      const x = free ? pin.x + dx * scale - w / 2 : Math.max(12, Math.min(W - w - 12, pin.x + dx * scale - w / 2))
      const y = Math.max(72, Math.min(H - h - 132, pin.y + dy * scale - h / 2))
      el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
      const lx = Math.max(x + 8, Math.min(x + w - 8, pin.x))
      svg += `<path d="M${pin.x.toFixed(1)} ${pin.y.toFixed(1)}L${lx.toFixed(1)} ${(y + h / 2 < pin.y ? y + h : y).toFixed(1)}"/><circle cx="${pin.x.toFixed(1)}" cy="${pin.y.toFixed(1)}" r="6"/>`
    }
    if (lines.current) lines.current.innerHTML = svg // numbers only
  }, [])

  useEffect(() => {
    const box = root.current
    const c = canvas.current
    if (!box || !c) return
    let dead = false
    let started = false
    let visible = false
    const start = async () => {
      started = true
      try {
        const { createShop } = await import('./scene')
        if (dead) return
        const font = getComputedStyle(box).getPropertyValue('--font-head') || 'sans-serif'
        const s = createShop({
          canvas: c,
          graph,
          font,
          still: window.matchMedia('(prefers-reduced-motion:reduce)').matches,
          onHover: setHot,
          onPick: (id) => go(id),
          onPins: place,
          onReady: () => setState('ready'),
        })
        shop.current = s
        s.resize(box.clientWidth, box.clientHeight)
        if (current.current !== 'shop') s.go(current.current, inset(current.current), true)
        s.run(visible)
        document.fonts.load(`700 40px ${font}`).then(() => !dead && s.repaint(), () => {})
      } catch {
        if (!dead) setState('off') // no WebGL: the picture stays
      }
    }
    const see = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (visible && !started) void start()
        shop.current?.run(visible)
      },
      { rootMargin: '150px' },
    )
    see.observe(box)
    const fit = new ResizeObserver(() => shop.current?.resize(box.clientWidth, box.clientHeight))
    fit.observe(box)
    const fromHash = () => {
      const id = nodeFromHash(window.location.hash, graph)
      if (!id || id === current.current) return
      box.scrollIntoView({ block: 'start' })
      go(id, false)
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => {
      dead = true
      see.disconnect()
      fit.disconnect()
      window.removeEventListener('hashchange', fromHash)
      shop.current?.dispose()
      shop.current = null
    }
  }, [graph, go, inset, place])

  // new labels appear after the scene was drawn: put them where their points are
  useLayoutEffect(() => place(pins.current), [node, state, place])

  if (!graph.bays.length) return null
  const kids = kidsOf(graph, node)
  const up = parentOf(node)
  const s = isPoint(node) ? services[POINT_SERVICE[node]] : null
  const symptoms = SYMPTOMS.filter((p) => graph.bays.some((b) => graph.points[b].includes(p)))
  const summary = (id: NodeId) => (id === 'shop' || isPoint(id) ? '' : graph.points[id].map((p) => t.nodes[p]).join(', '))

  return (
    <section
      ref={root}
      id="shop"
      className={`shop ${state}`}
      aria-labelledby="shop-title"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && up) go(up)
      }}
    >
      <picture>
        <source media="(max-width:699px)" srcSet="/img/shop/poster-mobile.webp" />
        <img className="shop-poster" src="/img/shop/poster.webp" alt="" width={1600} height={800} fetchPriority="high" />
      </picture>
      <canvas ref={canvas} role="img" aria-label={t.canvas} />
      <div className="shop-top">
        <div className={node === 'shop' ? '' : 'sr-only'}>
          <h2 id="shop-title">{t.title}</h2>
          {state !== 'off' && (
            <p>
              <span className="mouse">{t.hint}</span>
              <span className="touch">{t.hintTouch}</span>
            </p>
          )}
        </div>
        {node !== 'shop' && (
          <nav aria-label={t.where}>
            {trail(node).map((id) => (
              <button key={id} type="button" aria-current={id === node ? 'location' : undefined} onClick={() => go(id)}>
                {t.nodes[id]}
              </button>
            ))}
          </nav>
        )}
      </div>
      <svg ref={lines} className="shop-lines" aria-hidden="true" />
      {state === 'ready' &&
        kids.map((id) => (
          <button
            key={id}
            type="button"
            ref={(el) => {
              if (el) tags.current.set(id, el)
              return () => void tags.current.delete(id)
            }}
            className={`shop-tag ${hot === id ? 'on' : ''}`}
            onClick={() => go(id)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && shop.current?.hover(id)}
            onPointerLeave={() => shop.current?.hover(null)}
            onFocus={() => shop.current?.hover(id)}
            onBlur={() => shop.current?.hover(null)}
          >
            {t.nodes[id]}
            {summary(id) && <small>{summary(id)}</small>}
          </button>
        ))}
      <div className="shop-foot" hidden={Boolean(s)}>
        <p>{t.notice}</p>
        <div className="shop-chips">
          {symptoms.map((id) => (
            <button key={id} type="button" onClick={() => go(id)}>
              {t.symptoms[id]}
            </button>
          ))}
        </div>
      </div>
      <aside ref={panel} className={`shop-panel ${s ? 'open' : ''}`} aria-live="polite" inert={!s}>
        {s && (
          <div className="in" key={node}>
            <button ref={close} type="button" className="x" aria-label={t.back} onClick={() => up && go(up)}>
              ×
            </button>
            <h3>{s.title}</h3>
            {s.summary && <p>{s.summary}</p>}
            <dl>
              <div>
                <dt>{labels.price}</dt>
                <dd>{s.price}</dd>
              </div>
              <div>
                <dt>{labels.time}</dt>
                <dd>{s.time}</dd>
              </div>
            </dl>
            <CallButton c={contacts} label={labels.call} />
            {s.includes.length > 0 && (
              <>
                <h4>{labels.includes}</h4>
                <ul>
                  {s.includes.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            {s.signs.length > 0 && (
              <>
                <h4>{labels.signs}</h4>
                <ul>
                  {s.signs.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            <Link href={s.href}>{t.details} →</Link>
          </div>
        )}
      </aside>
    </section>
  )
}

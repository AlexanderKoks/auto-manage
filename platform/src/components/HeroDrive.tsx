import type { CSSProperties } from 'react'
import type { HeroCar } from '@/lib/data/settings'

/**
 * Hero car "driving": a side photo stays in place, the spoke discs spin around the hub centres,
 * the body bobs slightly, and the road, lane marks and light streaks run past.
 * The disc is a pre-cut image centred on the hub when given (true spin); otherwise it is cut from
 * the photo with background-position. Pure CSS; stops for prefers-reduced-motion.
 */
export function HeroDrive({ car, alt }: { car: HeroCar; alt: string }) {
  const h = 100 / car.ratio // image height in units of its width (width = 100)
  const wheel = (cx: number, cyPct: number, rim?: string): CSSProperties => {
    const d = car.rimD
    const cy = (cyPct / 100) * h
    const x0 = cx - d / 2
    const y0 = cy - d / 2
    const box = { left: `${x0}%`, top: `${(y0 / h) * 100}%`, width: `${d}%` }
    if (rim) return { ...box, backgroundImage: `url(${rim})`, backgroundSize: '100% 100%', backgroundPosition: '50% 50%' }
    return {
      ...box,
      backgroundImage: `url(${car.src})`,
      backgroundSize: `${(100 / d) * 100}% auto`,
      backgroundPosition: `${(x0 / (100 - d)) * 100}% ${(y0 / (h - d)) * 100}%`,
    }
  }
  const rims = [wheel(car.rearX, car.rearY, car.rearRim), wheel(car.frontX, car.frontY, car.frontRim)]
  return (
    <div className="drive" role="img" aria-label={alt}>
      <div className="road" aria-hidden="true">
        <i className="lane" />
        <i className="streak s1" />
        <i className="streak s2" />
        <i className="streak s3" />
      </div>
      <div className="car-wrap" style={{ aspectRatio: `${car.ratio}` }}>
        <div className="car-body">
          <span className="shadow" aria-hidden="true" />
          <img src={car.src} alt="" width={1600} height={Math.round(1600 / car.ratio)} fetchPriority="high" draggable={false} />
          {rims.map((st, k) => {
            const bg = { backgroundImage: st.backgroundImage, backgroundSize: st.backgroundSize, backgroundPosition: st.backgroundPosition }
            return (
              <span key={k} className="rim" style={st} aria-hidden="true">
                {/* two trailing copies a few degrees behind fake a rotational motion blur */}
                <b style={bg} />
                <b style={bg} />
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}

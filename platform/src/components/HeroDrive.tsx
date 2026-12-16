import type { CSSProperties } from 'react'
import type { HeroCar } from '@/lib/data/settings'

/**
 * Hero car "driving": a side photo stays in place, its rims (cut from the same photo with CSS)
 * spin, the body bobs slightly, and the road, lane marks and light streaks run past.
 * Pure CSS, no JS. Everything stops for prefers-reduced-motion (see .drive in styles.css).
 */
export function HeroDrive({ car, alt }: { car: HeroCar; alt: string }) {
  const h = 100 / car.ratio // image height in units of its width (width = 100)
  const wheel = (cx: number, cyPct: number): CSSProperties => {
    const d = car.rimD
    const cy = (cyPct / 100) * h
    const x0 = cx - d / 2
    const y0 = cy - d / 2
    return {
      left: `${x0}%`,
      top: `${(y0 / h) * 100}%`,
      width: `${d}%`,
      // the rim is the same photo, scaled up and shifted so only the wheel shows through the circle
      backgroundImage: `url(${car.src})`,
      backgroundSize: `${(100 / d) * 100}% auto`,
      backgroundPosition: `${(x0 / (100 - d)) * 100}% ${(y0 / (h - d)) * 100}%`,
    }
  }
  const rims = [wheel(car.rearX, car.rearY), wheel(car.frontX, car.frontY)]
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
          {rims.map((st, k) => (
            <span key={k} className="rim" style={st} aria-hidden="true">
              {/* three copies a few degrees apart fake a rotational motion blur */}
              <b style={{ backgroundImage: st.backgroundImage, backgroundSize: st.backgroundSize, backgroundPosition: st.backgroundPosition }} />
              <b style={{ backgroundImage: st.backgroundImage, backgroundSize: st.backgroundSize, backgroundPosition: st.backgroundPosition }} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

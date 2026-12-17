'use client'

import { useState } from 'react'
import type { Locale } from '@/i18n/config'
import { EXAMPLE_APR, getFinanceDict } from '@/i18n/finance'

const TERMS = [36, 48, 60, 72]
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

/** Monthly payment of a fixed-rate loan. */
export function payment(principal: number, aprPct: number, months: number) {
  if (principal <= 0) return 0
  const r = aprPct / 100 / 12
  return r === 0 ? principal / months : (principal * r) / (1 - (1 + r) ** -months)
}

/** Event the calculator sends so the pre-qualification form can start from the same numbers. */
export type FinUse = { pay: number; down: number; trade: boolean; band: string }

/** Payment calculator. Example rates only; it runs in the browser and sends nothing. */
export function FinanceCalc({ locale, price: initial = 14900 }: { locale: Locale; price?: number }) {
  const d = getFinanceDict(locale)
  const [price, setPrice] = useState(initial)
  const [down, setDown] = useState(2000)
  const [trade, setTrade] = useState(0)
  const [term, setTerm] = useState(60)
  const [band, setBand] = useState('good')
  const apr = EXAMPLE_APR[band]
  const principal = Math.max(0, price - down - trade)
  const pay = payment(principal, apr, term)
  const total = pay * term - principal

  const slider = (id: string, label: string, v: number, set: (n: number) => void, max: number, step: number) => (
    <div className="fc-row">
      <label htmlFor={id}>
        <span>{label}</span>
        <b>{usd(v)}</b>
      </label>
      <input id={id} type="range" min={0} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} style={{ ['--p' as string]: `${(v / max) * 100}%` }} />
    </div>
  )

  const use = () => {
    window.dispatchEvent(new CustomEvent<FinUse>('fin:use', { detail: { pay, down, trade: trade > 0, band } }))
    document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="fc">
      <div className="fc-in">
        {slider('fc-price', d.price, price, setPrice, 60000, 500)}
        {slider('fc-down', d.down, down, setDown, 20000, 250)}
        {slider('fc-trade', d.trade, trade, setTrade, 20000, 250)}
        <div className="fc-row">
          <span className="lbl">{d.term}</span>
          <div className="fc-picks" role="group" aria-label={d.term}>
            {TERMS.map((t) => (
              <button key={t} type="button" className="pick" aria-pressed={term === t} onClick={() => setTerm(t)}>
                {t} {d.months}
              </button>
            ))}
          </div>
        </div>
        <div className="fc-row">
          <span className="lbl">{d.credit}</span>
          <div className="fc-bands" role="group" aria-label={d.credit}>
            {d.bands.map(([k, name, range]) => (
              <button key={k} type="button" className="pick" aria-pressed={band === k} onClick={() => setBand(k)}>
                <b>{name}</b>
                <span>{range}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <aside className="fc-out" aria-live="polite">
        <div className="kicker">{d.estimate}</div>
        <p className="fc-pay">
          {usd(pay)}
          <small>{d.perMonth}</small>
        </p>
        <ul className="specs">
          <li>
            <span>{d.financed}</span>
            <span>{usd(principal)}</span>
          </li>
          <li>
            <span>{d.apr}</span>
            <span>{apr}%</span>
          </li>
          <li>
            <span>{d.term}</span>
            <span>
              {term} {d.months}
            </span>
          </li>
          <li>
            <span>{d.interest}</span>
            <span>{usd(total)}</span>
          </li>
        </ul>
        <button type="button" className="btn btn-red" onClick={use}>
          {d.useNumbers}
        </button>
        <p className="small">{d.calcNote}</p>
      </aside>
    </div>
  )
}

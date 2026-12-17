'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '@/i18n/config'
import { getFinanceDict } from '@/i18n/finance'
import type { FinUse } from './FinanceCalc'

const LANGS = [
  ['en', 'English'],
  ['es', 'Español'],
  ['ru', 'Русский'],
] as const

type Pick = number | null

/**
 * Four-step pre-qualification (car and budget, credit and income, housing, contact).
 * DEMO: nothing leaves the browser. No SSN, date of birth or ID is asked: in the live version the full
 * credit application stays with the lender's secure form (Vehicles.creditAppUrl, Dealer Essential).
 */
export function FinanceForm({ locale, phone }: { locale: Locale; phone: string }) {
  const d = getFinanceDict(locale)
  const q = d.q
  const [step, setStep] = useState(1)
  const [done, setDone] = useState(false)
  const [tried, setTried] = useState(false)
  const [hasCar, setHasCar] = useState<Pick>(null)
  const [car, setCar] = useState('')
  const [budget, setBudget] = useState<Pick>(null)
  const [down, setDown] = useState<Pick>(null)
  const [trade, setTrade] = useState<Pick>(null)
  const [credit, setCredit] = useState<Pick>(null)
  const [work, setWork] = useState<Pick>(null)
  const [income, setIncome] = useState<Pick>(null)
  const [job, setJob] = useState<Pick>(null)
  const [home, setHome] = useState<Pick>(null)
  const [rent, setRent] = useState('')
  const [addr, setAddr] = useState<Pick>(null)
  const [who, setWho] = useState({ name: '', phone: '', email: '', zip: '' })
  const [lang, setLang] = useState<string>(locale)
  const [consent, setConsent] = useState(false)

  // The calculator's "use these numbers" fills step 1 and the credit band.
  useEffect(() => {
    const on = (e: Event) => {
      const v = (e as CustomEvent<FinUse>).detail
      setBudget(v.pay < 300 ? 0 : v.pay < 400 ? 1 : v.pay < 500 ? 2 : 3)
      setDown(v.down <= 0 ? 0 : v.down < 1000 ? 1 : v.down <= 3000 ? 2 : 3)
      setTrade(v.trade ? 0 : 1)
      setCredit(d.bands.findIndex(([k]) => k === v.band))
      setStep(1)
      setDone(false)
    }
    window.addEventListener('fin:use', on)
    return () => window.removeEventListener('fin:use', on)
  }, [d.bands])

  const ok = [
    budget != null && down != null,
    credit != null && work != null && income != null,
    home != null && addr != null,
    who.name.trim().length > 1 && /^[\d\s()+-]{10,}$/.test(who.phone) && /^\d{5}$/.test(who.zip) && consent && (!who.email || /^\S+@\S+\.\S+$/.test(who.email)),
  ]
  const next = () => {
    if (!ok[step - 1]) return setTried(true)
    setTried(false)
    if (step < 4) setStep(step + 1)
    else setDone(true)
  }
  const reset = () => {
    setDone(false)
    setStep(1)
  }

  const picks = (label: string, opts: readonly string[], v: Pick, set: (n: number) => void, cls = 'fn-picks', missing = false) => (
    <div className={missing ? 'fn-q miss' : 'fn-q'}>
      <span className="lbl">{label}</span>
      <div className={cls} role="group" aria-label={label}>
        {opts.map((o, i) => (
          <button key={o} type="button" className="pick" aria-pressed={v === i} onClick={() => set(i)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  )
  const need = (v: Pick) => tried && v == null

  const sum: [string, string][] = [
    [d.sCar, hasCar === 0 ? car || q.carYes : hasCar === 1 ? q.carNo : '—'],
    [d.sBudget, budget != null ? q.budgets[budget] : '—'],
    [d.sDown, down != null ? q.downs[down] : '—'],
    [d.sCredit, credit != null ? d.bands[credit][1] : '—'],
    [d.sIncome, income != null ? q.incomes[income] : '—'],
    [d.sHome, home != null ? q.homes[home] : '—'],
  ]

  if (done)
    return (
      <div className="bk-done">
        <div className="ok-box" role="status">
          <h2>
            {d.doneTitle} <span className="ph-note">{d.demoTag}</span>
          </h2>
          <p>{d.doneText}</p>
        </div>
        <ul className="specs">
          {sum.map(([k, v]) => (
            <li key={k}>
              <span>{k}</span>
              <span>{v}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn" onClick={reset}>
          {d.again}
        </button>
      </div>
    )

  return (
    <div className="bk">
      <form
        className="bk-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          next()
        }}
      >
        <ol className="bk-steps">
          {d.steps.map((s, i) => (
            <li key={s} className={i + 1 === step ? 'now' : i + 1 < step ? 'done' : ''}>
              <span className="dot">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <p className="bk-of">
          {d.stepOf(step)} · {d.steps[step - 1]}
        </p>

        {step === 1 && (
          <fieldset aria-labelledby="fn-h1">
            <h3 id="fn-h1" className="bk-h">
              {d.steps[0]}
            </h3>
            {picks(q.car, [q.carYes, q.carNo], hasCar, setHasCar, 'fn-picks two')}
            {hasCar === 0 && (
              <label>
                <span className="lbl">
                  {q.carWhich} <em>· {q.carWhichHint}</em>
                </span>
                <input value={car} onChange={(e) => setCar(e.target.value)} placeholder="2015 Mercedes-Benz S550" />
              </label>
            )}
            {picks(q.budget, q.budgets, budget, setBudget, 'fn-picks', need(budget))}
            {picks(q.downQ, q.downs, down, setDown, 'fn-picks', need(down))}
            {picks(q.tradeQ, [q.yes, q.no], trade, setTrade, 'fn-picks two')}
          </fieldset>
        )}

        {step === 2 && (
          <fieldset aria-labelledby="fn-h2">
            <h3 id="fn-h2" className="bk-h">
              {d.steps[1]}
            </h3>
            <div className={need(credit) ? 'fn-q miss' : 'fn-q'}>
              <span className="lbl">
                {q.creditQ} <em>· {q.creditHint}</em>
              </span>
              <div className="fc-bands" role="group" aria-label={q.creditQ}>
                {d.bands.map(([k, name, range], i) => (
                  <button key={k} type="button" className="pick" aria-pressed={credit === i} onClick={() => setCredit(i)}>
                    <b>{name}</b>
                    <span>{range}</span>
                  </button>
                ))}
              </div>
            </div>
            {picks(q.workQ, q.works, work, setWork, 'fn-picks five', need(work))}
            {picks(q.incomeQ, q.incomes, income, setIncome, 'fn-picks', need(income))}
            {picks(q.jobQ, q.times, job, setJob)}
          </fieldset>
        )}

        {step === 3 && (
          <fieldset aria-labelledby="fn-h3">
            <h3 id="fn-h3" className="bk-h">
              {d.steps[2]}
            </h3>
            {picks(q.homeQ, q.homes, home, setHome, 'fn-picks', need(home))}
            <label>
              <span className="lbl">
                {q.rentQ} <em>· {q.rentHint}</em>
              </span>
              <input inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value.replace(/[^\d,$]/g, ''))} placeholder="$1,200" />
            </label>
            {picks(q.addrQ, q.times, addr, setAddr, 'fn-picks', need(addr))}
          </fieldset>
        )}

        {step === 4 && (
          <fieldset aria-labelledby="fn-h4">
            <h3 id="fn-h4" className="bk-h">
              {d.steps[3]}
            </h3>
            <div className="bk-two">
              <label>
                <span className="lbl">{q.name} *</span>
                <input autoComplete="name" value={who.name} aria-invalid={tried && who.name.trim().length < 2} onChange={(e) => setWho({ ...who, name: e.target.value })} />
              </label>
              <label>
                <span className="lbl">{q.phone} *</span>
                <input type="tel" autoComplete="tel" value={who.phone} aria-invalid={tried && !/^[\d\s()+-]{10,}$/.test(who.phone)} onChange={(e) => setWho({ ...who, phone: e.target.value })} />
              </label>
              <label>
                <span className="lbl">{q.email}</span>
                <input type="email" autoComplete="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} />
              </label>
              <label>
                <span className="lbl">{q.zip} *</span>
                <input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={who.zip} aria-invalid={tried && !/^\d{5}$/.test(who.zip)} onChange={(e) => setWho({ ...who, zip: e.target.value.replace(/\D/g, '') })} />
              </label>
            </div>
            <div className="fn-q">
              <span className="lbl">{q.lang}</span>
              <div className="bk-langs" role="group" aria-label={q.lang}>
                {LANGS.map(([k, n]) => (
                  <button key={k} type="button" className="pick" aria-pressed={lang === k} onClick={() => setLang(k)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <label className={tried && !consent ? 'consent miss' : 'consent'}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{q.consent}</span>
            </label>
          </fieldset>
        )}

        {tried && !ok[step - 1] && (
          <p className="bk-alert" role="alert">
            {d.required}
          </p>
        )}
        <div className="bk-nav">
          {step > 1 && (
            <button type="button" className="bk-back" onClick={() => (setTried(false), setStep(step - 1))}>
              {d.back}
            </button>
          )}
          <button type="submit" className="btn btn-red">
            {step < 4 ? d.next : d.send}
          </button>
        </div>
      </form>

      <aside className="bk-aside">
        <div className="kicker">{d.summary}</div>
        <ul className="specs">
          {sum.map(([k, v]) => (
            <li key={k}>
              <span>{k}</span>
              <span>{v}</span>
            </li>
          ))}
        </ul>
        <p className="fn-secure">{d.secure}</p>
        <div className="talk">
          {d.bandTitle}
          <b>{phone}</b>
        </div>
      </aside>
    </div>
  )
}

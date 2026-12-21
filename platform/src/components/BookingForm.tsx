'use client'

import { useActionState, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { submitBooking, type FormState } from '@/app/(frontend)/[locale]/actions'
import { localePath, type Locale } from '@/i18n/config'
import { getBookDict } from '@/i18n/book'
import { formatDay } from '@/lib/booking/time'
import type { Calendars } from '@/lib/data/requests'
import { BookingCalendar } from './BookingCalendar'
import { Honeypot } from './FormBits'

export type BookService = { id: number; title: string; price: string; inspection: boolean }

type Props = {
  locale: Locale
  services: BookService[]
  calendars: Calendars
  preselect?: number
  phone: string
  where: string
}

const LANGS = [
  ['en', 'English'],
  ['es', 'Español'],
  ['ru', 'Русский'],
] as const

/** Shows "13:30" as "1:30 pm" in English; other languages keep 24-hour time. */
const slotLabel = (s: string, locale: Locale) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s)
  if (!m || locale !== 'en') return s
  const h = Number(m[1])
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`
}

const YEARS = Array.from({ length: 2027 - 1995 }, (_, i) => String(2026 - i))

/**
 * Four-step booking (service, date and time, car, contact) from the Claude Design mockup.
 * Everything lives in one form; hidden inputs carry the choices to the same server action as before.
 */
export function BookingForm({ locale, services, calendars, preselect, phone, where }: Props) {
  const d = getBookDict(locale)
  const [state, action, pending] = useActionState<FormState, FormData>(submitBooking, {})
  const [step, setStep] = useState(preselect ? 2 : 1)
  const [service, setService] = useState<number | 'other' | null>(preselect ?? null)
  const [day, setDay] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [car, setCar] = useState({ year: '', make: '', model: '' })
  const [note, setNote] = useState('')
  const [who, setWho] = useState({ name: '', phone: '', email: '' })
  const [lang, setLang] = useState<string>(locale)
  const [consent, setConsent] = useState(false)
  const [tried, setTried] = useState(false)
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()

  // Newest free places win: from the page (also after a refresh) or from a refused submit.
  const [fresh, setFresh] = useState(calendars)
  const [seenPage, setSeenPage] = useState(calendars)
  if (calendars !== seenPage) {
    setSeenPage(calendars)
    setFresh(calendars)
  }
  const [seenState, setSeenState] = useState(state)
  if (state !== seenState) {
    setSeenState(state)
    if (state.calendars) {
      // The time was taken while the customer filled the form: back to the calendar, nothing typed is lost
      setFresh(state.calendars)
      setTime(null)
      setStep(2)
    }
  }
  const days = (typeof service === 'number' ? fresh[service] : undefined) ?? fresh.any
  const curDay = days.find((x) => x.day === day)
  // A choice survives only while it is still free, e.g. after switching to a service with its own limit
  const okTime = curDay?.times.some((x) => x.time === time && x.free) ? time : null

  const cur = services.find((s) => s.id === service)
  const svcName = cur ? cur.title : service === 'other' ? d.other : '—'
  const svcPrice = cur ? cur.price : service === 'other' ? d.otherPrice : ''
  const dayText = day ? formatDay(day, locale === 'en' ? 'en-US' : locale, { weekday: 'short', month: 'short', day: 'numeric' }) : ''
  const whenText = day ? `${dayText}${okTime ? `, ${slotLabel(okTime, locale)}` : ''}` : '—'
  const whenLabel = cur?.inspection ? d.inspection : d.dropoff
  const carText = [car.year, car.make, car.model].filter(Boolean).join(' ') || '—'
  const serverErr = state.errors ?? {}
  const nameErr = (tried && !who.name.trim()) || !!serverErr.name
  const phoneErr = (tried && who.phone.replace(/\D/g, '').length < 7) || !!serverErr.phone
  const canNext = step === 1 ? service != null : step === 2 ? !!okTime : step === 3 ? !!(car.year && car.make.trim() && car.model.trim()) : true
  const message = [note.trim(), d.langLine(LANGS.find((l) => l[0] === lang)?.[1] ?? lang)].filter(Boolean).join('\n')

  if (state.ok)
    return (
      <div className="bk-done">
        <div className="ok-box">
          <h2>{d.sentTitle}</h2>
          <p>{d.sentLead(who.name.split(' ')[0] || '', who.phone)}</p>
        </div>
        <ul className="specs">
          <li>
            <span>{d.service}</span>
            <span>{[svcName, svcPrice].filter(Boolean).join(' · ')}</span>
          </li>
          <li>
            <span>{whenLabel}</span>
            <span>{whenText}</span>
          </li>
          <li>
            <span>{d.car}</span>
            <span>{carText}</span>
          </li>
          <li>
            <span>{d.where}</span>
            <span>{where}</span>
          </li>
        </ul>
        <Link className="btn" href={localePath(locale)}>
          {d.home}
        </Link>
        <p className="small">
          {d.change} {phone}.
        </p>
      </div>
    )

  const next = () => {
    if (!canNext) return
    if (step === 1) startRefresh(() => router.refresh()) // the page may have been open for a while
    setStep(step + 1)
  }

  return (
    <div className="bk">
      <div>
        <ol className="bk-steps">
          {d.steps.map((label, i) => {
            const n = i + 1
            return (
              <li key={label} className={n < step ? 'done' : n === step ? 'now' : undefined} aria-current={n === step ? 'step' : undefined}>
                <span className="dot">{n < step ? '✓' : n}</span>
                <span>{label}</span>
              </li>
            )
          })}
        </ol>
        <p className="bk-of">{d.stepOf(step, d.steps[step - 1])}</p>
        {step > 1 && (
          <div className="bk-strip">
            <span>{[svcName, day ? whenText : ''].filter(Boolean).join(' · ')}</span>
            <button type="button" onClick={() => setStep(1)}>
              {d.edit}
            </button>
          </div>
        )}

        <form
          action={action}
          className="bk-form"
          noValidate
          onSubmit={(e) => {
            if (step < 4) {
              e.preventDefault()
              next()
              return
            }
            setTried(true)
            if (!who.name.trim() || who.phone.replace(/\D/g, '').length < 7) e.preventDefault()
          }}
        >
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="service" value={typeof service === 'number' ? service : ''} />
          <input type="hidden" name="day" value={day ?? ''} />
          <input type="hidden" name="time" value={okTime ?? ''} />
          <input type="hidden" name="vehicle" value={carText === '—' ? '' : carText} />
          <input type="hidden" name="message" value={message} />
          <Honeypot />

          {step === 1 && (
            <fieldset aria-labelledby="bk-h1">
              <h2 className="bk-h" id="bk-h1">{d.needTitle}</h2>
              <p className="bk-lead">{d.needLead}</p>
              <div className="bk-svcs">
                {[...services.map((s) => ({ id: s.id as number | 'other', title: s.title, price: s.price })), { id: 'other' as const, title: d.other, price: d.otherPrice }].map((s) => (
                  <button key={s.id} type="button" className="pick" aria-pressed={service === s.id} onClick={() => setService(s.id)}>
                    <b>{s.title}</b>
                    <span>{s.price}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {step === 2 && (
            <fieldset aria-labelledby="bk-h2">
              <h2 className="bk-h" id="bk-h2">{d.dayTitle}</h2>
              <p className="bk-lead">{cur?.inspection ? d.inspectionNote : d.dayLead}</p>
              {state.calendars && !okTime && (
                <p className="bk-alert" role="alert">
                  {state.message}
                </p>
              )}
              {days.some((x) => x.left) ? (
                <BookingCalendar
                  locale={locale}
                  days={days}
                  value={day}
                  onPick={(v) => {
                    setDay(v)
                    setTime(null)
                  }}
                />
              ) : (
                <p className="bk-alert">
                  {d.noTimes} {phone}
                </p>
              )}
              <p className="sr-only" role="status">
                {refreshing ? d.loading : ''}
              </p>
              {curDay && curDay.left > 0 && (
                <>
                  <h3 className="bk-h3">{d.timeTitle(dayText)}</h3>
                  <div className="bk-times">
                    {curDay.times.map((x) => (
                      <button key={x.time} type="button" className="pick" aria-pressed={okTime === x.time} disabled={!x.free} onClick={() => setTime(x.time)}>
                        {slotLabel(x.time, locale)}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </fieldset>
          )}

          {step === 3 && (
            <fieldset aria-labelledby="bk-h3">
              <h2 className="bk-h" id="bk-h3">{d.carTitle}</h2>
              <p className="bk-lead">{d.carLead}</p>
              <div className="bk-car">
                <div>
                  <label htmlFor="b-year">{d.year}</label>
                  <select id="b-year" value={car.year} onChange={(e) => setCar({ ...car, year: e.target.value })}>
                    <option value="">—</option>
                    {YEARS.map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="b-make">{d.make}</label>
                  <input id="b-make" value={car.make} placeholder={d.makePh} maxLength={30} onChange={(e) => setCar({ ...car, make: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="b-model">{d.model}</label>
                  <input id="b-model" value={car.model} placeholder={d.modelPh} maxLength={30} onChange={(e) => setCar({ ...car, model: e.target.value })} />
                </div>
              </div>
              <div>
                <label htmlFor="b-note">
                  {d.note} <em>· {d.optional}</em>
                </label>
                <textarea id="b-note" value={note} placeholder={d.notePh} maxLength={1500} onChange={(e) => setNote(e.target.value)} />
              </div>
            </fieldset>
          )}

          {step === 4 && (
            <fieldset aria-labelledby="bk-h4">
              <h2 className="bk-h" id="bk-h4">{d.contactTitle}</h2>
              <p className="bk-lead">{d.contactLead}</p>
              {(nameErr || phoneErr || (state.message && !state.calendars)) && (
                <p className="bk-alert" role="alert">
                  {nameErr || phoneErr || serverErr.email ? d.checkField : state.message}
                </p>
              )}
              <div className="bk-two">
                <div>
                  <label htmlFor="b-name">{d.name}</label>
                  <input id="b-name" name="name" autoComplete="name" value={who.name} aria-invalid={nameErr} onChange={(e) => setWho({ ...who, name: e.target.value })} />
                  {nameErr && <div className="err">{d.nameErr}</div>}
                </div>
                <div>
                  <label htmlFor="b-phone">{d.phone}</label>
                  <input id="b-phone" name="phone" type="tel" autoComplete="tel" value={who.phone} aria-invalid={phoneErr} onChange={(e) => setWho({ ...who, phone: e.target.value })} />
                  {phoneErr && <div className="err">{d.phoneErr}</div>}
                </div>
              </div>
              <div>
                <label htmlFor="b-email">
                  {d.email} <em>· {d.optional}</em>
                </label>
                <input id="b-email" name="email" type="email" autoComplete="email" value={who.email} aria-invalid={!!serverErr.email} onChange={(e) => setWho({ ...who, email: e.target.value })} />
              </div>
              <div>
                <span className="lbl">{d.lang}</span>
                <div className="bk-langs">
                  {LANGS.map(([id, label]) => (
                    <button key={id} type="button" className="pick" aria-pressed={lang === id} onClick={() => setLang(id)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="check">
                <input type="checkbox" name="smsConsent" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {d.consent}
              </label>
            </fieldset>
          )}

          <div className="bk-nav">
            {step > 1 && (
              <button type="button" className="bk-back" onClick={() => setStep(step - 1)}>
                ← {d.back}
              </button>
            )}
            <button className="btn btn-red" type="submit" disabled={!canNext || pending}>
              {step === 4 ? d.send : d.next}
            </button>
          </div>
        </form>
      </div>

      <aside className="bk-aside">
        <div className="kicker">{d.yourBooking}</div>
        <ul className="specs">
          <li>
            <span>{d.service}</span>
            <span>
              {svcName}
              {svcPrice && <em>{svcPrice}</em>}
            </span>
          </li>
          <li>
            <span>{whenLabel}</span>
            <span>{whenText}</span>
          </li>
          <li>
            <span>{d.car}</span>
            <span>{carText}</span>
          </li>
        </ul>
        <p className="small">{d.priceNote}</p>
        <div className="talk">
          <span>{d.preferTalk}</span>
          <b>{phone}</b>
        </div>
      </aside>
    </div>
  )
}

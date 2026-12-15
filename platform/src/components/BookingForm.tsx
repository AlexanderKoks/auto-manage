'use client'

import { useActionState } from 'react'
import { submitBooking, type FormState } from '@/app/(frontend)/[locale]/actions'
import type { Locale } from '@/i18n/config'
import type { FormDict } from '@/i18n/dictionaries'
import { Field, Honeypot } from './FormBits'

type Props = {
  locale: Locale
  t: FormDict
  services: { id: number; title: string }[]
  slots: string[]
  preselect?: number
}

export function BookingForm({ locale, t, services, slots, preselect }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitBooking, {})
  if (state.ok) return <p className="ok">{state.message}</p>
  const today = new Date().toISOString().slice(0, 10)
  return (
    <form action={action} className="form" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <div>
        <label htmlFor="f-service">{t.book.service}</label>
        <select id="f-service" name="service" defaultValue={preselect ?? ''}>
          <option value="">—</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>
      <div className="two">
        <div>
          <label htmlFor="f-date">{t.book.date}</label>
          <input id="f-date" name="preferredDate" type="date" min={today} />
        </div>
        <div>
          <label htmlFor="f-slot">{t.book.slot}</label>
          <select id="f-slot" name="timeSlot">
            <option value="">—</option>
            {slots.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <Field name="vehicle" label={t.book.vehicle} state={state} />
      <div className="two">
        <Field name="name" label={t.book.name} state={state} autoComplete="name" required />
        <Field name="phone" label={t.book.phone} state={state} type="tel" autoComplete="tel" required />
      </div>
      <Field name="email" label={t.book.email} state={state} type="email" autoComplete="email" />
      <Field name="message" label={t.book.message} state={state} textarea />
      <label className="check">
        <input type="checkbox" name="smsConsent" /> {t.book.consent}
      </label>
      {state.message && <p className="err">{state.message}</p>}
      <button className="btn btn-red" type="submit" disabled={pending}>
        {t.book.submit}
      </button>
    </form>
  )
}

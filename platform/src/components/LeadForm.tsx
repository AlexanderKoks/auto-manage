'use client'

import { useActionState } from 'react'
import { submitLead, type FormState } from '@/app/(frontend)/[locale]/actions'
import type { Locale } from '@/i18n/config'
import type { FormDict } from '@/i18n/dictionaries'
import { Field, Honeypot } from './FormBits'

type Extra = { vin: string; vinHint: string; msgDefault: string }

export function LeadForm({ locale, partId, t, extra }: { locale: Locale; partId: number; t: FormDict; extra?: Extra }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitLead, {})
  if (state.ok) return <p className="ok">{state.message}</p>
  return (
    <form action={action} className="form" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="part" value={partId} />
      <Honeypot />
      <div className="two">
        <Field name="name" label={t.book.name} state={state} autoComplete="name" required />
        <Field name="phone" label={t.book.phone} state={state} type="tel" autoComplete="tel" required />
      </div>
      {extra ? (
        <div className="two">
          <Field name="email" label={t.book.email} state={state} type="email" autoComplete="email" />
          <div>
            <Field name="vin" label={extra.vin} state={state} />
            <small className="hint">{extra.vinHint}</small>
          </div>
        </div>
      ) : (
        <Field name="email" label={t.book.email} state={state} type="email" autoComplete="email" />
      )}
      <Field name="message" label={t.lead.message} state={state} textarea defaultValue={extra?.msgDefault} />
      <label className="check">
        <input type="checkbox" name="smsConsent" /> {t.book.consent}
      </label>
      {state.message && <p className="err">{state.message}</p>}
      <button className="btn btn-red" type="submit" disabled={pending}>
        {t.lead.submit}
      </button>
    </form>
  )
}

'use client'

import { useState } from 'react'
import { Button, useField } from '@payloadcms/ui'

/**
 * "Decode VIN" button on a vehicle: fills year, make, model and trim from the free NHTSA vPIC service.
 * Runs in the browser (vPIC allows cross-origin calls), no key and no cost. Only empty fields are filled.
 */
export function VinDecode() {
  const vin = useField<string>({ path: 'vin' })
  const year = useField<number>({ path: 'year' })
  const make = useField<string>({ path: 'make' })
  const model = useField<string>({ path: 'model' })
  const trim = useField<string>({ path: 'trim' })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async () => {
    const v = String(vin.value ?? '').trim().toUpperCase()
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(v)) return setMsg('Enter a 17-character VIN first.')
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${v}?format=json`)
      const x = (await r.json())?.Results?.[0] ?? {}
      if (!x.Make) return setMsg(`Not found: ${x.ErrorText || 'unknown VIN'}`)
      const title = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
      const filled: string[] = []
      const fill = (f: { value: unknown; setValue: (v: unknown) => void }, v: unknown, name: string) => {
        if (!f.value && v) {
          f.setValue(v)
          filled.push(name)
        }
      }
      fill(year as never, x.ModelYear && Number(x.ModelYear), 'year')
      fill(make as never, x.Make && title(x.Make), 'make')
      fill(model as never, x.Model, 'model')
      fill(trim as never, x.Trim || x.Series, 'trim')
      const extra = [x.DisplacementL && `${Number(x.DisplacementL).toFixed(1)}L`, x.EngineCylinders && `${x.EngineCylinders} cyl`, x.FuelTypePrimary, x.DriveType, x.BodyClass]
        .filter(Boolean)
        .join(' · ')
      setMsg(`${x.ModelYear} ${x.Make} ${x.Model}${extra ? ` · ${extra}` : ''}. ${filled.length ? `Filled: ${filled.join(', ')}.` : 'Fields already filled, nothing changed.'}`)
    } catch {
      setMsg('NHTSA did not answer. Try again or fill in by hand.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <Button buttonStyle="secondary" size="small" onClick={run} disabled={busy}>
        {busy ? 'Decoding…' : 'Decode VIN'}
      </Button>
      {msg && <p style={{ margin: '6px 0 0', fontSize: 13, opacity: 0.8 }}>{msg}</p>}
    </div>
  )
}

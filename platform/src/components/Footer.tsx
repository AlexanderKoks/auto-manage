import type { Dictionary } from '@/i18n/dictionaries'
import type { Setting } from '@/payload-types'

export function Footer({ t, s }: { t: Dictionary; s: Setting }) {
  const a = s.address
  return (
    <footer className="footer">
      <div className="wrap cols">
        <div>
          <h3>{s.businessName ?? 'Mila Auto Service'}</h3>
          {s.phone && (
            <p>
              <a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a>
            </p>
          )}
        </div>
        <div>
          <h3>{t.footer.address}</h3>
          <p>
            {a?.street}
            <br />
            {a?.city}, {a?.region} {a?.zip}
          </p>
        </div>
        <div>
          <h3>{t.footer.hours}</h3>
          {(s.hours ?? []).map((h) => (
            <div key={h.id ?? h.days}>
              {h.days}: {h.closed ? '—' : `${h.open}–${h.close}`}
            </div>
          ))}
        </div>
      </div>
      <div className="wrap" style={{ marginTop: 32 }}>
        © {new Date().getFullYear()} Mila Auto Group LLC. {t.footer.rights}
      </div>
    </footer>
  )
}

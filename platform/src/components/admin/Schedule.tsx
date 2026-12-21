import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'
import { hasRole, isAdmin } from '@/access/roles'
import { dayRule, occupies } from '@/lib/booking/availability'
import { loadRules } from '@/lib/booking/rules'
import { addDays, formatDay, isDay, shopInstant, shopTime } from '@/lib/booking/time'
import { CloseDay, StatusButtons } from './ScheduleActions'

const line = '1px solid var(--theme-elevation-150)'

/** Seven days of visits on one screen: who comes, when, with what car, and how many places are left. */
export async function Schedule({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const allowed = isAdmin(user) || hasRole(user, 'service-advisor')
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <Gutter>{allowed ? <Week payload={payload} from={String(searchParams?.from ?? '')} /> : <p>Your role has no access to bookings.</p>}</Gutter>
    </DefaultTemplate>
  )
}

async function Week({ payload, from }: { payload: AdminViewServerProps['payload']; from: string }) {
  const today = shopTime(new Date()).day
  const start = isDay(from) ? from : today
  const [rules, found] = await Promise.all([
    loadRules({ payload }),
    payload.find({
      collection: 'bookings',
      where: {
        and: [
          { startsAt: { greater_than_equal: shopInstant(start, '00:00').toISOString() } },
          { startsAt: { less_than: shopInstant(addDays(start, 7), '00:00').toISOString() } },
        ],
      },
      sort: 'startsAt',
      depth: 1,
      pagination: false,
      overrideAccess: true, // the role is checked above
    }),
  ])
  const visits = found.docs.map((b) => ({ ...b, ...shopTime(new Date(b.startsAt!)) }))

  return (
    <div style={{ paddingBottom: 60 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
        <h1 style={{ margin: 0, marginRight: 'auto' }}>Schedule</h1>
        <Link href={`/admin/schedule?from=${addDays(start, -7)}`}>← Earlier</Link>
        <Link href="/admin/schedule">Today</Link>
        <Link href={`/admin/schedule?from=${addDays(start, 7)}`}>Later →</Link>
        <Link href="/admin/collections/bookings/create" style={{ background: '#E1141C', color: '#fff', padding: '10px 16px', textDecoration: 'none' }}>
          + New booking
        </Link>
      </div>
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((day) => {
        const list = visits.filter((v) => v.day === day)
        const taken = list.filter((v) => occupies(v.status)).length
        const { maxCars, times } = dayRule(rules, day)
        const open = maxCars > 0 && times.length > 0
        return (
          <section key={day} data-day={day} style={{ border: line, marginBottom: 14, opacity: open || list.length ? 1 : 0.6 }}>
            <header style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', padding: '10px 16px', background: 'var(--theme-elevation-50)' }}>
              <b>
                {day === today ? 'Today, ' : day === addDays(today, 1) ? 'Tomorrow, ' : ''}
                {formatDay(day, 'en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </b>
              <span style={{ marginRight: 'auto', color: taken > maxCars ? '#E1141C' : undefined }}>
                {open ? `${taken} of ${maxCars} cars` : `Closed${taken ? `, ${taken} booked` : ''}`}
              </span>
              {open && day >= today && <CloseDay day={day} />}
            </header>
            {list.map((v) => (
              <div key={v.id} style={{ display: 'flex', gap: '6px 18px', alignItems: 'center', flexWrap: 'wrap', padding: '12px 16px', borderTop: line, opacity: occupies(v.status) ? 1 : 0.5 }}>
                <b style={{ minWidth: 48 }}>{v.time}</b>
                <span style={{ flex: '1 1 220px' }}>
                  <Link href={`/admin/collections/bookings/${v.id}`}>{v.name}</Link> · <a href={`tel:${v.phone}`}>{v.phone}</a>
                  <br />
                  <span style={{ opacity: 0.75 }}>{[v.vehicle, typeof v.service === 'object' ? v.service?.title : null].filter(Boolean).join(' · ') || 'No details'}</span>
                </span>
                <span style={{ minWidth: 84, fontWeight: v.status === 'New' ? 700 : 400 }}>{v.status}</span>
                <StatusButtons id={v.id} status={v.status ?? 'New'} />
              </div>
            ))}
          </section>
        )
      })}
      <p>
        Holidays and other limits: <Link href="/admin/collections/booking-exceptions">Closed days &amp; limits</Link>
      </p>
    </div>
  )
}

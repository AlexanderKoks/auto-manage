import type { Locale } from '@/i18n/config'
import { getBookDict } from '@/i18n/book'
import type { CalendarDay } from '@/lib/booking/availability'
import { addDays, formatDay, weekday } from '@/lib/booking/time'

type Props = { locale: Locale; days: CalendarDay[]; value: string | null; onPick: (day: string) => void }

/** Free days in week rows. The status is always written out, never shown by colour alone. */
export function BookingCalendar({ locale, days, value, onPick }: Props) {
  const d = getBookDict(locale)
  const tag = locale === 'en' ? 'en-US' : locale
  const firstDow = locale === 'ru' ? 1 : 0 // Russian weeks start on Monday
  const skip = (weekday(days[0].day) - firstDow + 7) % 7
  const label = (x: CalendarDay) => (x.status === 'closed' ? d.statusClosed : x.status === 'full' ? d.statusFull : d.statusLeft(x.left))
  return (
    <div className="bk-cal">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="bk-dow" aria-hidden="true">
          {formatDay(addDays(days[0].day, i - skip), tag, { weekday: 'short' })}
        </div>
      ))}
      {days.map((x, i) => (
        <button
          key={x.day}
          type="button"
          className={`pick ${x.status}`}
          style={i === 0 ? { gridColumnStart: skip + 1 } : undefined}
          aria-pressed={value === x.day}
          aria-label={`${formatDay(x.day, tag, { weekday: 'long', month: 'long', day: 'numeric' })}, ${label(x)}`}
          disabled={!x.left}
          onClick={() => onPick(x.day)}
        >
          <small className="mon">{i === 0 || x.day.endsWith('-01') ? formatDay(x.day, tag, { month: 'short' }) : ''}</small>
          <b>{Number(x.day.slice(8))}</b>
          <small>{label(x)}</small>
        </button>
      ))}
    </div>
  )
}

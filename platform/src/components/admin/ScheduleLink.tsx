import Link from 'next/link'

export function ScheduleLink() {
  return (
    <Link href="/admin/schedule" className="nav__link" style={{ fontWeight: 600, marginBottom: 12 }}>
      Schedule
    </Link>
  )
}

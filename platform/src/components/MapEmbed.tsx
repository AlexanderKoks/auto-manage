/**
 * Google map of the shop, shown right away (no click). loading="lazy" lets the browser fetch it only
 * when the visitor scrolls near it, so the top of the home page stays fast. Uses the free keyless embed URL.
 * The owner can hide it: Company settings → Website → Show Map.
 */
export function MapEmbed({ query, label }: { query: string; label: string }) {
  return (
    <div className="map-box">
      <iframe title={label} src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
    </div>
  )
}

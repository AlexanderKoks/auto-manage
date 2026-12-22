'use client'

/**
 * Light/dark switch. With no choice saved the site keeps its designed look (dark home, light inner pages);
 * after a click the whole site follows the choice, remembered in this browser (localStorage "theme").
 * The saved choice is applied before first paint by THEME_SCRIPT in the layout, so there is no flash.
 */
export function ThemeToggle({ label }: { label: string }) {
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement
    const saved = root.dataset.theme
    const isLight = saved ? saved === 'light' : Boolean(e.currentTarget.closest('.light'))
    const next = isLight ? 'dark' : 'light'
    root.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // private mode: the choice lasts until the page is closed
    }
  }
  return (
    <button type="button" className="theme" onClick={toggle} aria-label={label} title={label}>
      <svg className="sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" fill="currentColor" />
        <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      </svg>
      <svg className="moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="currentColor" d="M20.6 14.6A8.6 8.6 0 0 1 9.4 3.4a8.6 8.6 0 1 0 11.2 11.2z" />
      </svg>
    </button>
  )
}

/** Inline, runs first in <body>, before paint. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

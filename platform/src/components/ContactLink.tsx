'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

/**
 * Menu link to the home page "Find us" block (/#visit). It is a section of the home page, not a page,
 * so the server can't mark it as current: here it is marked while that block is on screen
 * (or the URL ends in #visit), and unmarked when the visitor scrolls away.
 */
export function ContactLink({ href, label }: { href: string; label: string }) {
  const [on, setOn] = useState(false)
  // After a click (or arriving on /#visit) stay marked while the page scrolls down to the block
  const pinned = useRef(false)
  const pin = () => {
    pinned.current = true
    setOn(true)
  }
  useEffect(() => {
    const el = document.getElementById('visit')
    if (!el) return
    const byHash = () => location.hash === '#visit' && pin()
    byHash()
    window.addEventListener('hashchange', byHash)
    // "On screen" = the block crosses the middle band of the viewport
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) pinned.current = false
        if (!pinned.current) setOn(e.isIntersecting)
      },
      { rootMargin: '-35% 0px -35% 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.removeEventListener('hashchange', byHash)
    }
  }, [])
  return (
    <Link href={href} aria-current={on ? 'location' : undefined} onClick={pin}>
      {label}
    </Link>
  )
}

'use client'

import { useEffect, useRef } from 'react'

/** Submits the surrounding GET form when a select, radio or checkbox changes (filters without an extra click). */
export function AutoSubmit() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const onChange = (e: Event) => {
      const el = e.target as HTMLInputElement
      if (el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'checkbox') {
        // a new make makes the chosen model meaningless
        if (el.name === 'make') {
          const model = form.elements.namedItem('model') as HTMLSelectElement | null
          if (model) model.value = ''
        }
        const page = form.elements.namedItem('page') as HTMLInputElement | null
        if (page) page.value = ''
        form.requestSubmit()
      }
    }
    form.addEventListener('change', onChange)
    return () => form.removeEventListener('change', onChange)
  }, [])
  return <span ref={ref} hidden />
}

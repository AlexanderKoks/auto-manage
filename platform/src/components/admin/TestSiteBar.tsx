import React from 'react'
import { env } from '@/lib/env'

/** Yellow bar on every admin page of the test site, so nobody enters real parts there by mistake. */
export const TestSiteBar = () =>
  env.isTest ? (
    <div
      role="note"
      style={{ background: '#ffc400', color: '#111', textAlign: 'center', fontWeight: 600, padding: '8px 16px' }}
    >
      Test site. Do not enter real parts or customers here: this data is not on the live site.
    </div>
  ) : null

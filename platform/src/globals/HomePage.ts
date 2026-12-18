import type { GlobalConfig, Field } from 'payload'
import { rolesOr } from '../access/roles'
import { getHomeDict } from '../i18n/home'
import { getDictionary } from '../i18n/dictionaries'

const h = getHomeDict('en')
const t = getDictionary('en')

/** Optional localized text; the grey placeholder shows the built-in English text used while the field is empty. */
const txt = (name: string, def: string | readonly string[], label?: string, lines = false): Field =>
  lines
    ? {
        name,
        label,
        type: 'textarea',
        localized: true,
        admin: {
          placeholder: (def as readonly string[]).join('\n'),
          rows: (def as readonly string[]).length,
          description: `One line per row (${(def as readonly string[]).length} lines); one of them is drawn as outlined text. Empty = default.`,
        },
      }
    : { name, label, type: 'text', localized: true, admin: { placeholder: def as string, description: 'Empty = default text' } }

/**
 * Home page texts, block by block in the order they appear on the site.
 * Every field is optional: empty means the built-in text (shown as the grey placeholder), so the page never breaks.
 * Switch the locale at the top to edit ES and RU; an empty ES/RU field shows the built-in ES/RU text.
 */
export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Home page',
  admin: { group: 'Website', description: 'Texts of the home page, top to bottom. Leave a field empty to keep the default text shown in grey.' },
  access: { read: () => true, update: rolesOr('content-editor') },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          fields: [
            txt('heroKicker', t.hero.kicker, 'Small line above the title'),
            txt('heroTitle', h.title, 'Title', true),
            txt('heroLead', t.hero.lead, 'Text under the title'),
            {
              name: 'stats',
              label: 'Facts under the hero (4)',
              type: 'array',
              localized: true,
              maxRows: 4,
              admin: { description: `Empty = placeholders: ${h.stats.map((s) => s.v).join(', ')}. Fill all four with real facts.` },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', type: 'text', required: true, admin: { placeholder: '15+', width: '30%' } },
                    { name: 'label', type: 'text', required: true, admin: { placeholder: 'Years repairing cars in Dallas' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Services & how it works',
          fields: [
            txt('servicesKicker', h.servicesKicker, 'Services: small line'),
            txt('servicesTitle', h.servicesTitle, 'Services: title', true),
            txt('howKicker', h.howKicker, 'How it works: small line'),
            txt('howTitle', h.howTitle, 'How it works: title', true),
            {
              name: 'steps',
              label: 'How it works: steps (3)',
              type: 'array',
              localized: true,
              maxRows: 3,
              admin: { description: `Empty = ${h.steps.map((s) => s.t).join(' → ')}` },
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea', required: true },
              ],
            },
            txt('partsKicker', h.partsKicker, 'Parts: small line'),
            txt('partsLead', h.partsLead, 'Parts: text'),
          ],
        },
        {
          label: 'Reviews',
          fields: [
            txt('reviewsKicker', h.reviewsKicker, 'Small line'),
            txt('reviewsTitle', h.reviewsTitle, 'Title'),
            txt('reviewsScore', h.reviewsScore, 'Rating line'),
            {
              name: 'reviews',
              type: 'array',
              localized: true,
              maxRows: 6,
              admin: { description: 'Real Google reviews, with the customer’s permission. Empty = three placeholder cards.' },
              fields: [
                { name: 'text', type: 'textarea', required: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, admin: { placeholder: 'Maria G.' } },
                    { name: 'date', type: 'text', admin: { placeholder: 'November 2026' } },
                    { name: 'stars', type: 'number', min: 1, max: 5, defaultValue: 5 },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Visit & final call',
          fields: [
            txt('visitKicker', h.visitKicker, 'Visit: small line'),
            txt('visitTitle', h.visitTitle, 'Visit: title', true),
            txt('serving', h.serving, 'Visit: area served'),
            txt('ctaTitle', h.ctaTitle, 'Final call: title', true),
            txt('ctaLead', h.ctaLead, 'Final call: text'),
          ],
        },
      ],
    },
  ],
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getFinanceDict } from '@/i18n/finance'
import { getContacts } from '@/lib/data/settings'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { FinanceCalc } from '@/components/FinanceCalc'
import { FinanceForm } from '@/components/FinanceForm'

type P = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getFinanceDict(locale).title, alternates: { canonical: localePath(locale, '/finance') } }
}

/** Finance: hero, payment calculator, how it works, pre-qualification (demo, sends nothing), FAQ. */
export default async function FinancePage({ params }: P) {
  const { locale } = await params
  const c = await getContacts(locale)
  const t = getDictionary(locale)
  const d = getFinanceDict(locale)
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/finance" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.finance }]} />
      <main id="main">
        <section className="fn-hero">
          <div className="wrap">
            <div className="kicker">{d.kicker}</div>
            <h1>
              {d.h1[0]} <span className="ol">{d.h1[1]}</span>
            </h1>
            <p className="lead">{d.lead}</p>
            <div className="btn-row">
              <a className="btn btn-red" href="#apply">
                {d.ctaApply}
              </a>
              <a className="btn" href="#calc">
                {d.ctaCalc}
              </a>
            </div>
          </div>
          <div className="wrap">
            <div className="stats">
              {d.stats.map(([b, s]) => (
                <div key={b}>
                  <b>{b}</b>
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="calc" className="fn-calc">
          <div className="wrap">
            <div className="kicker">{d.calcKicker}</div>
            <h2>{d.calcTitle}</h2>
            <p className="lead">{d.calcLead}</p>
            <FinanceCalc locale={locale} />
          </div>
        </section>

        <section className="fn-dark">
          <div className="wrap">
            <div className="kicker">{d.howKicker}</div>
            <h2>{d.howTitle}</h2>
            <ol className="steps fn-steps">
              {d.how.map(([h, p], i) => (
                <li key={h}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{h}</h3>
                    <p>{p}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="apply" className="fn-apply">
          <div className="wrap">
            <div className="bk-intro">
              <div>
                <div className="kicker">{d.appKicker}</div>
                <h2>{d.appTitle}</h2>
                <p className="lead">{d.appLead}</p>
              </div>
            </div>
            <FinanceForm locale={locale} phone={c.phone} />
          </div>
        </section>

        <section className="fn-faq">
          <div className="wrap fn-faq-grid">
            <div>
              <div className="kicker">{d.faqKicker}</div>
              <h2>{d.faqTitle}</h2>
            </div>
            <div className="faq">
              {d.faq.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="wrap">
            <div>
              <h2>{d.bandTitle}</h2>
              <p>{d.bandText}</p>
            </div>
            <div className="btn-row">
              <span className="btn btn-call">{c.phone}</span>
              <Link className="btn btn-red" href={localePath(locale, '/services')}>
                {d.bandCta}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

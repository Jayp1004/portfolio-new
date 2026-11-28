import { Link } from '../router'
import { CASE_STUDIES } from '../content/caseStudies'
import { metaFor } from '../content/seo'
import { useHead } from '../hooks/useHead'
import s from './NotFound.module.css'

export function NotFound() {
  useHead(metaFor('/404'))
  return (
    <main id="main" tabIndex={-1} className={s.wrap}>
      <div className={s.card}>
        <span className={s.tab}>Not filed here</span>
        <h1 className={s.h1}>Page not found</h1>
        <p className={s.text}>There is no page at this address. The link may have a typo, or the page may have moved.</p>
        <div className={s.actions}>
          <Link className={s.btn} to="/" data-magnetic="">Go to the home page</Link>
          {Object.values(CASE_STUDIES).map((cs) => (
            <Link key={cs.slug} className={s.link} to={`/work/${cs.slug}`}><span className="draw">{cs.title}</span></Link>
          ))}
        </div>
        <span className={s.hole} aria-hidden="true" />
      </div>
    </main>
  )
}

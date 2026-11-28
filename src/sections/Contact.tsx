import { CONTACT, PROFILE } from '../content/site'
import { Link } from '../router'
import { Reveal, RevealHeading, SectionDivider } from '../components/Reveal'
import { useToast } from '../state/toastContext'
import s from './sections.module.css'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers, or no clipboard permission: select the address so it can be copied by hand.
    const el = document.getElementById('contact-email')
    const sel = window.getSelection()
    if (el && sel) {
      const range = document.createRange()
      range.selectNodeContents(el)
      sel.removeAllRanges()
      sel.addRange(range)
    }
    return false
  }
}

export function Contact() {
  const toast = useToast()
  return (
    <section id="contact" className={s.sec} aria-labelledby="contact-h">
      <SectionDivider section="contact" />
      <RevealHeading id="contact-h" className={s.h2} text="Contact" />
      <Reveal>
        <p id={CONTACT.id} className={s.lead}>{CONTACT.text}</p>
        <a id="contact-email" className={s.email} href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
        <div className={s.contactRow}>
          <button
            type="button"
            className={s.btn}
            data-magnetic=""
            onClick={async () => toast((await copyText(PROFILE.email)) ? 'Email address copied' : 'Address selected. Press Ctrl+C to copy it.')}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
            Copy address
          </button>
          <a href={PROFILE.github} target="_blank" rel="noopener"><span className="draw">GitHub</span></a>
          <a href={PROFILE.linkedin} target="_blank" rel="noopener"><span className="draw">LinkedIn</span></a>
          <Link to="/cv"><span className="draw">CV</span></Link>
          <span className={s.at}>{PROFILE.location}</span>
        </div>
      </Reveal>
    </section>
  )
}

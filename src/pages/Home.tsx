import { Drawer } from '../components/Drawer'
import { metaFor } from '../content/seo'
import { useHead } from '../hooks/useHead'
import { SideColumn } from '../components/SideColumn'
import { useSlashShortcut, useTypingDemo } from '../hooks/useTypingDemo'
import { About } from '../sections/About'
import { Contact } from '../sections/Contact'
import { Journey } from '../sections/Journey'
import { MoreProjects } from '../sections/MoreProjects'
import { Work } from '../sections/Work'
import { Footer } from './Footer'
import s from './Home.module.css'

/** The typing demo and the "/" shortcut read the ask state. Kept in their own component, so each typed
 *  character re-renders only what shows the question, not the whole page. */
function Demo() {
  useTypingDemo()
  useSlashShortcut()
  return null
}

export function Home() {
  useHead(metaFor('/'))

  return (
    <div className={s.page}>
      <Demo />
      <SideColumn />
      <main id="main" className={s.main} tabIndex={-1}>
        <Drawer />
        <div className={s.sections}>
          <Work />
          <MoreProjects />
          <About />
          <Journey />
          <Contact />
        </div>
        <Footer home />
      </main>
    </div>
  )
}

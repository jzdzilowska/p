import { useEffect, useRef, useState } from 'react'
import './App.css'
import { profile, about, now, experience, education, sideWork } from './data'
import Favorites from './Favorites'
import LoadingScreen from './LoadingScreen'
import WorldClock from './WorldClock'
import CustomCursor from './CustomCursor'
import AmbientAscii from './AmbientAscii'
import DefinitionTerm from './DefinitionTerm'
import HoverImage from './HoverImage'
import ScrollHome from './ScrollHome'
import ExperienceEntry from './ExperienceEntry'
import Writing from './Writing'
import ProjectPost from './ProjectPost'
import gpuindexPost from './posts/gpuindex.md?raw'
import { lenis } from './lib/smoothScroll'
import { viewFromHash, type View } from './routes'

type NavigationView = Exclude<View, 'writing' | 'gpuindex'>

// Pages that live under a nav section, so that section stays highlighted.
const parentView: Partial<Record<View, NavigationView>> = {
  gpuindex: 'projects',
}

const navigation: { id: NavigationView; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Side Work' },
  { id: 'favorites', label: 'Getting Personal' },
]

function AboutView() {
  return (
    <section className="about-copy" aria-label="About">
      {about.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex}>
          {paragraph.map((segment, segmentIndex) =>
            'href' in segment ? (
              <a
                href={segment.href}
                target="_blank"
                rel="noreferrer"
                key={segmentIndex}
              >
                {segment.text}
              </a>
            ) : 'image' in segment && segment.image !== undefined ? (
              <HoverImage
                label={segment.text}
                src={segment.image}
                key={segmentIndex}
              />
            ) : 'definition' in segment &&
              segment.definition !== undefined &&
              segment.id !== undefined ? (
              <DefinitionTerm
                id={segment.id}
                term={segment.text}
                definition={segment.definition}
                key={segmentIndex}
              />
            ) : (
              segment.text
            ),
          )}
        </p>
      ))}
    </section>
  )
}

function ExperienceView() {
  return (
    <>
      <section className="experience-list" aria-label="Work experience">
        <ExperienceEntry {...now} />
        {experience.map((item) => (
          <ExperienceEntry {...item} key={item.company} />
        ))}
      </section>

      <section className="row">
        <div className="label">Education</div>
        <div className="content">
          <div className="entry">
            <div className="entry-head">
              <div>
                <div className="entry-title">{education.school}</div>
                <div className="entry-sub">{education.degree}</div>
              </div>
              <div className="entry-date">{education.dates}</div>
            </div>
            <div className="section-text education-detail">{education.detail}</div>
          </div>
        </div>
      </section>
    </>
  )
}

function ProjectsView() {
  return (
    <section className="about-copy" aria-label="Side work">
      {sideWork.map((item) => (
        <p key={item.name}>
          {item.href.startsWith('/#/') ? (
            <a href={item.href}>{item.name}</a>
          ) : (
            <a href={item.href} target="_blank" rel="noreferrer">
              {item.name}
            </a>
          )}{' '}
          ({item.date})
        </p>
      ))}
    </section>
  )
}

function App() {
  const [activeView, setActiveView] = useState<View>(() =>
    viewFromHash(window.location.hash),
  )
  const [showScrollHome, setShowScrollHome] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const syncViewWithHash = () =>
      setActiveView(viewFromHash(window.location.hash))

    window.addEventListener('hashchange', syncViewWithHash)
    return () => window.removeEventListener('hashchange', syncViewWithHash)
  }, [])

  useEffect(() => {
    const header = headerRef.current
    if (!header) return

    const observer = new IntersectionObserver(([entry]) => {
      setShowScrollHome(
        !entry.isIntersecting && entry.boundingClientRect.top < 0,
      )
    })

    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const locked = activeView === 'about'
    document.documentElement.classList.toggle('about-view-locked', locked)
    document.body.classList.toggle('about-view-locked', locked)

    if (locked) {
      lenis.stop()
    } else {
      lenis.start()
    }

    return () => {
      document.documentElement.classList.remove('about-view-locked')
      document.body.classList.remove('about-view-locked')
    }
  }, [activeView])

  return (
    <>
      <CustomCursor />
      <LoadingScreen />
      <AmbientAscii />
      <ScrollHome
        name={profile.name}
        visible={showScrollHome}
        onActivate={() => {
          const reduceMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
          ).matches
          lenis.scrollTo(0, { immediate: reduceMotion })
        }}
      />

      <div className="page">
        <header className="header" id="top" ref={headerRef}>
          <h1>{profile.name}</h1>
          <div className="title">{profile.title}</div>
          <div className="links">
            <a href={`mailto:${profile.email}`}>Email</a>
            <a href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={profile.x} target="_blank" rel="noreferrer">
              X
            </a>
          </div>
          <div className="portrait-reveal" aria-hidden="true">
            <img src="/portrait.webp" alt="" width="520" height="780" />
          </div>
        </header>

        <nav className="nav" aria-label="Portfolio">
          {navigation.map((item) => {
            const isActive =
              activeView === item.id || parentView[activeView] === item.id
            return (
              <button
                type="button"
                className={`nav-link${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (item.id === 'about') {
                    window.history.pushState(
                      null,
                      '',
                      `${window.location.pathname}${window.location.search}`,
                    )
                    setActiveView('about')
                  } else {
                    window.location.hash = `/${item.id}`
                  }
                }}
                key={item.id}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        <main className="view-panel">
          {activeView === 'about' && <AboutView />}
          {activeView === 'experience' && <ExperienceView />}
          {activeView === 'projects' && <ProjectsView />}
          {activeView === 'favorites' && <Favorites />}
          {activeView === 'writing' && <Writing />}
          {activeView === 'gpuindex' && (
            <ProjectPost source={gpuindexPost} label="Valuing GPU Collateral from Open Rental Data" />
          )}
        </main>

        <footer className="footer">
          Current as of {new Date().getFullYear()}
        </footer>
      </div>

      <div className="available-tag">AVAILABLE WORLDWIDE</div>
      <WorldClock />
    </>
  )
}

export default App

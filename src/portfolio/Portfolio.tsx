import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from 'react-router'
import './portfolio.css'
import {
  about,
  achievements,
  education,
  experience,
  hero,
  profile,
  projects,
  sections,
  simulations,
  skills,
  type PortfolioProject,
  type ProjectLink,
} from './content'
import Backdrop from './Backdrop'
import { useDepthStage } from './depthStage'
import Portrait from './Portrait'
import { PreviewVideo } from './PreviewVideo'
import {
  useActiveSection,
  useFinePointer,
  useInView,
  useMagnetic,
  pageZoom,
  useReducedMotion,
  useReveal,
  useScrollVars,
  useTilt,
} from './hooks'

// sections not in the nav are observed too, so the indicator clears while they are on screen
const sectionIds = [...sections.map((s) => s.id), 'education']
const v = (vars: Record<string, string | number>) => vars as CSSProperties

/* ───────────────────────── small pieces ───────────────────────── */

function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <Fragment key={i}>
          <span className="w">
            <span style={v({ '--i': start + i })}>{w}</span>
          </span>{' '}
        </Fragment>
      ))}
    </>
  )
}

function Arrow({ dir = 'right' }: { dir?: 'right' | 'up-right' | 'down' | 'up' }) {
  const rot = { right: 0, 'up-right': -45, down: 90, up: -90 }[dir]
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Mag({ className = '', children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useMagnetic<HTMLAnchorElement>(0.25)
  return (
    <a ref={ref} className={`mag ${className}`} {...rest}>
      {children}
    </a>
  )
}

function SectionHead({ index, label, title }: { index: string; label: string; title: string }) {
  return (
    <div className="shead">
      <p className="shead__label" data-reveal>
        <span>{index}</span>
        {label}
      </p>
      <h2 className="shead__title split" data-reveal>
        <Words text={title} />
      </h2>
    </div>
  )
}

/* ───────────────────────── cursor ───────────────────────── */

function Cursor() {
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const label = el.querySelector('span')!
    let x = -100
    let y = -100
    let cx = x
    let cy = y
    let frame = 0
    const loop = () => {
      cx += (x - cx) * 0.24
      cy += (y - cy) * 0.24
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`
      frame = Math.abs(x - cx) + Math.abs(y - cy) > 0.2 ? requestAnimationFrame(loop) : 0
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const z = pageZoom()
      x = e.clientX / z
      y = e.clientY / z
      el.classList.add('is-on')
      const t = (e.target as Element).closest?.('[data-cursor], a, button, summary, input, textarea, select, label')
      let mode = ''
      if (t) mode = t.matches('input, textarea, select') ? 'text' : t.getAttribute('data-cursor') ?? 'link'
      el.dataset.mode = mode
      label.textContent = t?.getAttribute('data-cursor-label') ?? ''
      if (!frame) frame = requestAnimationFrame(loop)
    }
    const leave = () => el.classList.remove('is-on')
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointerup', up)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerup', up)
    }
  }, [fine, reduced])

  if (!fine || reduced) return null
  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span className="cursor__label" />
    </div>
  )
}

/* ───────────────────────── navigation ───────────────────────── */

function Nav({ active, scrolled }: { active: string; scrolled: boolean }) {
  const [open, setOpen] = useState(false)
  const links = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const menuBtn = useRef<HTMLButtonElement>(null)

  const placePill = useCallback(() => {
    const host = links.current
    const p = pill.current
    if (!host || !p) return
    const a = host.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (!a) {
      p.style.opacity = '0'
      return
    }
    p.style.opacity = '1'
    p.style.width = `${a.offsetWidth}px`
    p.style.transform = `translateX(${a.offsetLeft}px)`
  }, [active])

  useLayoutEffect(() => {
    placePill()
  }, [placePill, scrolled])

  useEffect(() => {
    window.addEventListener('resize', placePill)
    document.fonts?.ready.then(placePill)
    return () => window.removeEventListener('resize', placePill)
  }, [placePill])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuBtn.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <nav
      className={`nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}
      aria-label="Primary"
    >
      <div className="nav__bar glass">
        <a href="#top" className="nav__brand" id="brand" onClick={() => setOpen(false)}>
          AFIF<span>.</span>
        </a>
        <div className="nav__links" ref={links}>
          <span className="nav__pill" ref={pill} aria-hidden="true" />
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} data-id={s.id} className={active === s.id ? 'is-active' : ''} aria-current={active === s.id ? 'location' : undefined}>
              {s.label}
            </a>
          ))}
        </div>
        <a className="nav__resume" href={profile.resume} download={profile.resumeFile}>
          Résumé <Arrow dir="down" />
        </a>
        <button
          ref={menuBtn}
          className="nav__menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
      </div>
      <div id="mobile-menu" className="nav__sheet glass" hidden={!open}>
        <ul>
          {sections.map((s, i) => (
            <li key={s.id} style={v({ '--i': i })}>
              <a href={`#${s.id}`} onClick={() => setOpen(false)} aria-current={active === s.id ? 'location' : undefined}>
                <span className="mono">0{i + 1}</span>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <a className="btn btn--primary" href={profile.resume} download={profile.resumeFile} onClick={() => setOpen(false)}>
          Download résumé <Arrow dir="down" />
        </a>
      </div>
    </nav>
  )
}

/* ───────────────────────── hero ───────────────────────── */

function Descriptor({ paused }: { paused: boolean }) {
  const [i, setI] = useState(0)
  const reduced = useReducedMotion()
  const [hold, setHold] = useState(false)
  useEffect(() => {
    if (reduced || paused || hold) return
    const t = setInterval(() => setI((n) => (n + 1) % hero.descriptors.length), 2800)
    return () => clearInterval(t)
  }, [reduced, paused, hold])
  return (
    <p className="descriptor" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
      <span className="sr-only">{hero.descriptors.join('. ')}</span>
      <span className="descriptor__track" aria-hidden="true">
        {hero.descriptors.map((d, n) => (
          <span key={d} className={n === i ? 'is-current' : n === (i + hero.descriptors.length - 1) % hero.descriptors.length ? 'is-prev' : ''}>
            {d}
          </span>
        ))}
      </span>
    </p>
  )
}

function Hero() {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref)
  return (
    <header id="top" className="hero" ref={ref} data-layer="">
      <div className="hero__grid wrap">
        <div className="hero__copy">
          <p className="eyebrow load" style={v({ '--d': 0 })}>
            {profile.location.split(',').slice(0, 2).join(',')}
          </p>
          <h1 className="hero__title split is-in">
            <span className="line line--soft">
              <Words text={hero.headline[0]} start={1} />
            </span>
            <span className="line">
              <Words text={hero.headline[1]} start={3} />
            </span>
          </h1>
          <p className="hero__intro load" style={v({ '--d': 6 })}>
            {hero.intro}
          </p>
          <div className="load" style={v({ '--d': 7 })}>
            <Descriptor paused={!inView} />
          </div>
          <div className="hero__actions load" style={v({ '--d': 8 })}>
            <Mag className="btn btn--primary" href={profile.resume} download={profile.resumeFile}>
              Download résumé <Arrow dir="down" />
            </Mag>
            <Mag className="btn btn--ghost" href="#projects">
              See my work <Arrow />
            </Mag>
          </div>
          <ul className="hero__links load" style={v({ '--d': 9 })} aria-label="Profiles">
            <li>
              <a href={profile.github} target="_blank" rel="noreferrer">
                GitHub <Arrow dir="up-right" />
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <Arrow dir="up-right" />
              </a>
            </li>
            <li>
              <a href={`mailto:${profile.email}`}>
                Email <Arrow dir="up-right" />
              </a>
            </li>
          </ul>
        </div>
        <div className="hero__visual">
          <div className="load" style={v({ '--d': 4 })}>
            <Portrait />
          </div>
        </div>
      </div>
      <a href="#about" className="scroll-cue" aria-label="Scroll to About">
        <span>Scroll</span>
        <i aria-hidden="true" />
      </a>
    </header>
  )
}

/* ───────────────────────── about ───────────────────────── */

function About() {
  return (
    <section id="about" className="section about wrap" data-layer="about">
      <SectionHead index="01" label="About" title={about.heading} />
      <div className="about__text">
        {about.body.map((p, i) => (
          <p key={i} data-reveal style={v({ '--d': i })}>
            {p}
          </p>
        ))}
      </div>
      <ul className="facts" aria-label="At a glance">
        {about.facts.map((f, i) => (
          <li key={f.label} data-reveal style={v({ '--d': i })}>
            <strong>{f.value}</strong>
            <span>{f.label}</span>
          </li>
        ))}
        <li data-reveal style={v({ '--d': 3 })}>
          <strong className="facts__place">{profile.location.split(',')[0]}</strong>
          <span>{profile.location.split(',').slice(1).map((p) => p.trim()).join(' ')}</span>
        </li>
      </ul>
    </section>
  )
}

/* ───────────────────────── experience ───────────────────────── */

function Experience() {
  // every entry starts open; each one can still be closed on its own
  const [open, setOpen] = useState<Set<string>>(() => new Set(experience.map((x) => x.id)))
  const [hover, setHover] = useState<string | null>(null)
  return (
    <section id="experience" className="section exp wrap" data-layer="experience" data-hold="0.3" data-hold-end="1.2">
      <SectionHead index="02" label="Experience" title="Where I've contributed." />
      <ol className="exp__list" data-reveal>
        {experience.map((x) => {
          const isOpen = open.has(x.id)
          return (
            <li
              key={x.id}
              className={`exp__item ${isOpen ? 'is-open' : ''} ${hover && hover !== x.id ? 'is-dim' : ''}`}
              onPointerEnter={() => setHover(x.id)}
              onPointerLeave={() => setHover(null)}
            >
              <span className="exp__node" aria-hidden="true" />
              <h3>
                <button
                  className="exp__head"
                  aria-expanded={isOpen}
                  aria-controls={`exp-${x.id}`}
                  onClick={() =>
                    setOpen((prev) => {
                      const next = new Set(prev)
                      if (isOpen) next.delete(x.id)
                      else next.add(x.id)
                      return next
                    })
                  }
                >
                  <span className="exp__dates">{x.dates}</span>
                  <span className="exp__role">{x.role}</span>
                  <span className="exp__org">{x.org}</span>
                  <span className="exp__summary">{x.summary}</span>
                  <span className="exp__toggle" aria-hidden="true" />
                </button>
              </h3>
              <div id={`exp-${x.id}`} className="exp__panel" inert={!isOpen} aria-hidden={!isOpen}>
                <div className="exp__panel-inner">
                  <ol className="exp__contribs">
                    {x.contributions.map((c, i) => (
                      <li key={i} style={v({ '--i': i })}>
                        <span className="mono" aria-hidden="true">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <p>{c}</p>
                      </li>
                    ))}
                  </ol>
                  <div className="exp__tags">
                    <span className="mono-label">{x.tagsLabel}</span>
                    <ul className="chips">
                      {x.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ───────────────────────── projects ───────────────────────── */

function PLink({ link }: { link: ProjectLink }) {
  if (!link.href) {
    // placeholder: visible while developing so it can be filled in, hidden on the live site
    return import.meta.env.DEV ? <span className="plink is-pending">{link.label} · add link in content.ts</span> : null
  }
  if (link.internal)
    return (
      <Link className="plink" to={link.href} viewTransition>
        {link.label} <Arrow />
      </Link>
    )
  return (
    <a className="plink" href={link.href} target="_blank" rel="noreferrer">
      {link.label} <Arrow dir="up-right" />
    </a>
  )
}

function ProjectMedia({ p }: { p: PortfolioProject }) {
  const tilt = useTilt<HTMLDivElement>(5)
  const primary = p.links.find((l) => l.internal && l.href)
  return (
    <div className="proj__media">
      <div className="tilt" ref={tilt}>
        {p.preview && <PreviewVideo src={p.preview.video} poster={p.preview.poster} label={p.preview.label} />}
        {primary && (
          <Link
            to={primary.href}
            viewTransition
            className="media-link"
            tabIndex={-1}
            aria-hidden="true"
            data-cursor="view"
            data-cursor-label="Open"
          />
        )}
      </div>
    </div>
  )
}

function ProjectBody({ p }: { p: PortfolioProject }) {
  return (
    <div className="proj__body">
      <p className="mono-label">
        {p.kicker} <span aria-hidden="true">·</span> {p.dates}
      </p>
      <h3 className="proj__title">{p.title}</h3>
      <p className="proj__desc">{p.description}</p>
      <ul className="proj__points">
        {p.points.map((pt) => (
          <li key={pt}>{pt}</li>
        ))}
      </ul>
      <ul className="chips" aria-label="Technologies">
        {p.stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="proj__links">
        {p.links.map((l) => (
          <PLink key={l.label} link={l} />
        ))}
      </div>
      {p.note && <p className="proj__note">{p.note}</p>}
    </div>
  )
}

function Projects() {
  // one section per project, so each one is its own layer when the page flies inward
  return (
    <>
      {projects.map((p, i) => (
        <section key={p.id} id={i === 0 ? 'projects' : undefined} className="section projects wrap" data-layer="projects">
          {i === 0 && <SectionHead index="03" label="Projects" title="Things I've built." />}
          <div className="projects__stack">
            {/* alternate sides: media left, then body left */}
            {i % 2 ? (
              <article className="proj proj--wide proj--flip" data-reveal>
                <ProjectBody p={p} />
                <ProjectMedia p={p} />
              </article>
            ) : (
              <article className="proj proj--wide" data-reveal>
                <ProjectMedia p={p} />
                <ProjectBody p={p} />
              </article>
            )}
          </div>
        </section>
      ))}
    </>
  )
}

/* ───────────────────────── skills ───────────────────────── */

type Glyph = (typeof skills)[number]['glyph']

function GlyphIcon({ kind }: { kind: Glyph }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg className={`glyph glyph--${kind}`} viewBox="0 0 32 32" aria-hidden="true">
      {kind === 'code' && (
        <g {...common}>
          <path className="g1" d="M11 10 5 16l6 6" />
          <path className="g2" d="M21 10l6 6-6 6" />
          <path className="g3" d="M18 8l-4 16" />
        </g>
      )}
      {kind === 'server' && (
        <g {...common}>
          <rect className="g1" x="6" y="7" width="20" height="7" rx="2" />
          <rect className="g2" x="6" y="18" width="20" height="7" rx="2" />
          <path className="g3" d="M10 10.5h.01M10 21.5h.01" strokeWidth="2.5" />
        </g>
      )}
      {kind === 'db' && (
        <g {...common}>
          <ellipse className="g1" cx="16" cy="9" rx="9" ry="3.5" />
          <path className="g2" d="M7 9v14c0 2 4 3.5 9 3.5s9-1.5 9-3.5V9" />
          <path className="g3" d="M7 16c0 2 4 3.5 9 3.5s9-1.5 9-3.5" />
        </g>
      )}
      {kind === 'layout' && (
        <g {...common}>
          <rect className="g1" x="5" y="6" width="22" height="20" rx="2.5" />
          <path className="g2" d="M5 12h22" />
          <path className="g3" d="M13 12v14" />
        </g>
      )}
      {kind === 'cloud' && (
        <g {...common}>
          <path className="g1" d="M10 23h13a5 5 0 0 0 .6-9.96A7 7 0 0 0 10.2 12 5.5 5.5 0 0 0 10 23Z" />
          <path className="g3" d="M16 26v-6m-3 3 3-3 3 3" />
        </g>
      )}
      {kind === 'vision' && (
        <g {...common}>
          <path className="g1" d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16Z" />
          <circle className="g2" cx="16" cy="16" r="4" />
          <path className="g3" d="M16 16h.01" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  )
}

function Skills() {
  const [sel, setSel] = useState<{ name: string; note: string; group: string } | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const gridInView = useInView(grid, '-25% 0px -15% 0px')
  return (
    <section id="skills" className="section skills wrap" data-layer="skills">
      <SectionHead index="04" label="Skills" title="My technical toolkit." />
      <div className="skills__grid" ref={grid}>
        {skills.map((g, gi) => (
          <div key={g.group} className="skill-group" data-reveal style={v({ '--d': gi % 3 })}>
            <div className="skill-group__head">
              <GlyphIcon kind={g.glyph} />
              <span className="mono">{String(gi + 1).padStart(2, '0')}</span>
              <h3>{g.group}</h3>
            </div>
            <ul className="skill-chips">
              {g.items.map((s) => {
                const show = () => setSel({ ...s, group: g.group })
                return (
                  <li key={s.name}>
                    <button
                      type="button"
                      className={`skill ${sel?.name === s.name ? 'is-active' : ''}`}
                      onPointerEnter={(e: ReactPointerEvent) => e.pointerType === 'mouse' && show()}
                      onFocus={show}
                      onClick={show}
                    >
                      {s.name}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className={`inspector glass ${gridInView || sel ? 'is-live' : ''}`} aria-live="polite">
        {sel ? (
          <p key={sel.name} className="inspector__in">
            <span className="mono-label">{sel.group}</span>
            <strong>{sel.name}</strong>
            <span className="inspector__note">{sel.note}</span>
          </p>
        ) : (
          <p className="inspector__hint">
            <span className="mono-label">Inspector</span>
            Hover, tap or tab to a technology to see where I&apos;ve used it.
          </p>
        )}
      </div>
    </section>
  )
}

/* ───────────────────────── education ───────────────────────── */

function Education() {
  return (
    <section id="education" className="section edu wrap" data-layer="education" data-hold="0.3" data-hold-end="0.9">
      <SectionHead index="05" label="Education" title="Education and achievements." />
      <div className="edu__grid">
        <ol className="edu__timeline">
          {education.map((e, i) => (
            <li key={e.title} data-reveal style={v({ '--d': i })}>
              <span className="mono-label">
                {e.dates}
                {e.graduation && ` · ${e.graduation}`}
              </span>
              <h3>{e.title}</h3>
              <p>{e.place}</p>
              <span className="edu__score">{e.score}</span>
            </li>
          ))}
        </ol>
        <ul className="edu__ach">
          {achievements.map((a, i) => (
            <li key={a.title} data-reveal style={v({ '--d': i })} >
              <span className="mono-label">{a.tag}</span>
              <h3>{a.title}</h3>
              <p>{a.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ───────────────────────── contact + footer ───────────────────────── */

function Contact() {
  const [copied, setCopied] = useState(false)
  const [sent, setSent] = useState(false)
  const reduced = useReducedMotion()
  const fine = useFinePointer()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  const spot = (e: ReactPointerEvent<HTMLElement>) => {
    if (!fine || reduced) return
    const r = e.currentTarget.getBoundingClientRect()
    const z = pageZoom()
    e.currentTarget.style.setProperty('--sx', `${(e.clientX - r.left) / z}px`)
    e.currentTarget.style.setProperty('--sy', `${(e.clientY - r.top) / z}px`)
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') ?? '').trim()
    const from = String(f.get('from') ?? '').trim()
    const message = String(f.get('message') ?? '').trim()
    const subject = `Hello from ${name || 'your portfolio'}`
    const body = `${message}\n\n${name}${from ? ` (${from})` : ''}`
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
    document.getElementById('brand')?.focus({ preventScroll: true })
  }

  return (
    <div className="closing" onPointerMove={spot} data-layer="contact">
      <div className="closing__dots" aria-hidden="true" />
      <section id="contact" className="section contact wrap">
        <p className="shead__label" data-reveal>
          <span>06</span>Contact
        </p>
        <h2 className="contact__title split" data-reveal>
          <Words text="Let's build something interesting." />
        </h2>
        <div className="contact__grid">
          <div className="contact__direct" data-reveal>
            <button type="button" className="email-btn" onClick={copy} data-cursor-label="Copy" data-cursor="view">
              <span className="email-btn__addr">{profile.email}</span>
              <span className="email-btn__hint" aria-live="polite">
                {copied ? 'Copied to clipboard ✓' : 'Click to copy the address'}
              </span>
            </button>
            <ul className="contact__links">
              <li>
                <a href={`mailto:${profile.email}`}>
                  Write an email <Arrow dir="up-right" />
                </a>
              </li>
              <li>
                <a href={profile.github} target="_blank" rel="noreferrer">
                  GitHub <span className="mono">/{profile.githubHandle}</span> <Arrow dir="up-right" />
                </a>
              </li>
              <li>
                <a href={profile.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn <Arrow dir="up-right" />
                </a>
              </li>
              <li>
                <a href={profile.resume} download={profile.resumeFile}>
                  Résumé <span className="mono">PDF</span> <Arrow dir="down" />
                </a>
              </li>
            </ul>
          </div>
          <form className="contact__form glass glass--dark" onSubmit={submit} data-reveal style={v({ '--d': 1 })}>
            <div className="field">
              <label htmlFor="cf-name">Name</label>
              <input id="cf-name" name="name" autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="cf-from">Your email</label>
              <input id="cf-from" name="from" type="email" autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="cf-msg">Message</label>
              <textarea id="cf-msg" name="message" rows={4} required />
            </div>
            <button type="submit" className="btn btn--light">
              {sent ? 'Opened your mail app' : 'Send message'} <Arrow />
            </button>
            <p className="form-note">This opens your email app with the message filled in. Nothing is stored on this site.</p>
          </form>
        </div>
      </section>
      <footer className="footer wrap">
        <span className="footer__brand">AFIF SHOWFEER</span>
        <ul>
          <li>
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </li>
          <li>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </li>
          <li>
            <a href={`mailto:${profile.email}`}>Email</a>
          </li>
          <li>
            <Link to={simulations.href} viewTransition>Simulations</Link>
          </li>
        </ul>
        <span className="footer__copy">© {new Date().getFullYear()} {profile.name}</span>
        <button type="button" className="to-top" onClick={toTop}>
          Back to top <Arrow dir="up" />
        </button>
      </footer>
    </div>
  )
}

/* ───────────────────────── page ───────────────────────── */

export default function Portfolio() {
  const root = useRef<HTMLDivElement>(null)
  const scrolled = useScrollVars(root)
  const reduced = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const spacer = useRef<HTMLDivElement>(null)
  // with reduced motion the page stays an ordinary scrolling page
  const flying = !reduced
  const stageActive = useDepthStage(stage, spacer, flying)
  const sectionActive = useActiveSection(sectionIds)
  const active = stageActive ?? sectionActive
  useReveal(root, !flying)

  useEffect(() => {
    const prevTitle = document.title
    document.title = `${profile.name} — Software Engineer`
    document.body.classList.add('pf-body')
    // deep links such as /#projects: the browser jumps before this page has rendered, so jump again
    // (when flying inward, useDepthStage handles this)
    const target = window.location.hash && !flying ? document.getElementById(window.location.hash.slice(1)) : null
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }))
    return () => {
      document.title = prevTitle
      document.body.classList.remove('pf-body')
    }
  }, [flying])

  return (
    <div className={`pf ${flying ? 'is-flying' : ''}`} ref={root}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Backdrop />
      <div className="progress" aria-hidden="true">
        <span />
      </div>
      <Cursor />
      <Nav active={active} scrolled={scrolled} />
      <div className="stage" ref={stage}>
        <Hero />
        <main id="main" tabIndex={-1}>
          <About />
          <Experience />
          <Projects />
          <Skills />
          <Education />
        </main>
        <Contact />
      </div>
      {/* gives the page its scroll length while the stage flies inward */}
      <div className="stage-spacer" ref={spacer} aria-hidden="true" />
    </div>
  )
}

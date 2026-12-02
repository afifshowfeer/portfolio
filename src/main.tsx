import { StrictMode, Suspense, lazy, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router'
import './index.css'
import Portfolio from './portfolio/Portfolio'
import { profile } from './portfolio/content'

// The simulation pages load three.js, so they are split out of the homepage bundle.
const Home = lazy(() => import('./pages/Home'))
const Project = lazy(() => import('./pages/Project'))

/** Start new pages at the top; leave back/forward to the browser's own scroll restoration. */
function ScrollToTop() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, type])
  return null
}

/** Shell around the illustrative simulations, styled to match the portfolio homepage. */
function SheetShell() {
  const { pathname } = useLocation()
  return (
    <div className="sheets mx-auto max-w-6xl px-4 sm:px-6">
      <header className="glass-panel sheets-nav">
        <Link to="/" viewTransition className="sheets-nav__brand">
          AFIF<span>.</span>
        </Link>
        <nav aria-label="Site" className="flex items-center">
          <Link to="/" viewTransition className="sheets-nav__link sheets-nav__link--wide">Home</Link>
          <Link
            to="/illustrative-simulations"
            viewTransition
            className="sheets-nav__link"
            aria-current={pathname === '/illustrative-simulations' ? 'page' : undefined}
          >
            Simulations
          </Link>
          <a href={profile.github} target="_blank" rel="noreferrer" className="sheets-nav__link sheets-nav__link--wide">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" className="sheets-nav__link sheets-nav__link--wide">LinkedIn</a>
        </nav>
        <a href={profile.resume} download={profile.resumeFile} className="pill-primary">Résumé</a>
      </header>
      <Suspense fallback={<p className="py-16 font-mono text-sm text-dim">Loading…</p>}>
        <Outlet />
      </Suspense>
      <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 font-mono text-xs text-dim">
        <span>Models built with Blender Python scripts. Stylized, not to scale.</span>
        <Link to="/" viewTransition className="hover:text-ink">← Back to portfolio</Link>
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Portfolio />} />
        <Route element={<SheetShell />}>
          <Route path="/illustrative-simulations" element={<Home />} />
          <Route path="/projects/:id" element={<Project />} />
        </Route>
        <Route path="*" element={<Portfolio />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)

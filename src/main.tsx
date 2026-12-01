import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import './index.css'
import Home from './pages/Home'
import Project from './pages/Project'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="flex items-center justify-between border-b border-line py-4 font-mono text-sm">
          <Link to="/" className="tracking-widest text-ink">AFIF SHOWFEER</Link>
          <nav className="flex gap-4 text-dim">
            <a href="https://github.com/afifshowfeer" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://linkedin.com/in/afif-showfeer-a84633238" target="_blank" rel="noreferrer">LinkedIn</a>
          </nav>
        </header>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects/:id" element={<Project />} />
          <Route path="*" element={<Home />} />
        </Routes>
        <footer className="mt-16 border-t border-line py-6 font-mono text-xs text-dim">
          Models built with Blender Python scripts. Stylized, not to scale.
        </footer>
      </div>
    </BrowserRouter>
  </StrictMode>,
)

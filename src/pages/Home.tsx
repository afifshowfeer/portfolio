import { Link } from 'react-router'
import { lazy } from 'react'
import Stage from '../story/Stage'
import { useReducedMotion, useStore } from '../story/useStore'
import { projects, upcoming } from '../data/projects'

const World = lazy(() => import('../story/World'))

const skills = {
  Languages: 'JavaScript, Python, C, Java, SQL, HTML, CSS',
  Frameworks: 'React, Next.js, Node.js, Django REST Framework, Tailwind CSS',
  Data: 'MySQL, MongoDB',
  Tools: 'Git, GitHub, Linux, Figma, AWS',
  'AI / ML': 'Machine learning, deep learning, computer vision, Pandas',
}

export default function Home() {
  const reducedMotion = useReducedMotion()
  const store = useStore(reducedMotion)
  const hero = projects[0]

  return (
    <main className="py-8">
      <section className="grid items-center gap-6 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-semibold">Systems that see and sense.</h1>
          <p className="mt-4 max-w-md text-dim">
            Computer Science undergraduate working on computer vision, IoT and backend APIs. Each project here is a
            drawing sheet you can step into.
          </p>
          <Link to={`/projects/${hero.id}`} className="mt-6 inline-block border border-amber px-4 py-2 font-mono text-sm text-amber">
            Open {hero.figure} →
          </Link>
        </div>
        <div className="pointer-events-none h-80 overflow-hidden border border-line sm:h-96">
          <Stage poster="/media/posters/city.png" alt="Miniature model of a road junction">
            {(active) => <World hero store={store} reducedMotion={reducedMotion} active={active} />}
          </Stage>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-sm text-cyan">PROJECT SHEETS</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {projects.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="border border-line bg-panel/60 p-4 hover:border-cyan">
              <div className="font-mono text-xs text-dim">{p.figure}</div>
              <div className="mt-1 font-semibold">{p.title}</div>
              <div className="mt-1 text-sm text-dim">{p.stack.slice(0, 3).join(', ')}</div>
            </Link>
          ))}
          {upcoming.map((p) => (
            <div key={p.title} className="border border-dashed border-line p-4 text-dim">
              <div className="font-mono text-xs">{p.figure} — in drafting</div>
              <div className="mt-1 font-semibold">{p.title}</div>
              <div className="mt-1 text-sm">{p.note}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-sm text-cyan">SKILLS</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
          {Object.entries(skills).map(([group, list]) => (
            <div key={group} className="contents">
              <dt className="font-mono text-dim">{group}</dt>
              <dd>{list}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  )
}

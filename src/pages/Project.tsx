import { Link, useParams } from 'react-router'
import { projects, type Project as ProjectData } from '../data/projects'
import ParkingStory from '../parking/Story'
import TruckStory from '../truck/Story'
import UavStory from '../story/Story'

/** project facts, shown beside the step summary below the simulation */
function About({ project }: { project: ProjectData }) {
  return (
    <aside className="sheet-card self-start p-6">
      <h2 className="eyebrow">About the project</h2>
      <p className="mt-4 leading-relaxed text-ink/85">{project.summary}</p>
      <dl className="mt-5 grid grid-cols-[5rem_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="font-mono text-xs leading-6 tracking-wide text-dim uppercase">Role</dt>
        <dd className="leading-6">{project.role}</dd>
        <dt className="font-mono text-xs leading-6 tracking-wide text-dim uppercase">When</dt>
        <dd className="leading-6">{project.dates}</dd>
        <dt className="font-mono text-xs leading-6 tracking-wide text-dim uppercase">Stack</dt>
        <dd className="leading-6">{project.stack.join(' · ')}</dd>
      </dl>
      <h3 className="mt-6 font-mono text-xs tracking-wide text-dim uppercase">My part</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/85">
        {project.contribution.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {project.note && <p className="mt-4 text-sm text-dim">{project.note}</p>}
    </aside>
  )
}

function Sheet({ project }: { project: ProjectData }) {
  const aside = <About project={project} />
  return (
    <main className="pt-6 pb-10">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <Link to="/illustrative-simulations" viewTransition className="font-mono text-xs text-dim">
            ← All simulations
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{project.title}</h1>
        </div>
        <p className="font-mono text-xs text-dim">
          {project.role} · {project.dates}
        </p>
      </header>

      {project.id === 'parking' ? (
        <ParkingStory key="parking" aside={aside} />
      ) : project.id === 'truck-rumble' ? (
        <TruckStory key="truck" aside={aside} />
      ) : (
        <UavStory key="uav" aside={aside} />
      )}

      {project.media.length > 0 && (
        <section className="mt-16">
          <h2 className="eyebrow">From the real project</h2>
          <div className={`mt-5 grid gap-6 ${project.media.length > 1 ? 'lg:grid-cols-2' : ''}`}>
            {project.media.map((item) => (
              <figure key={item.src} className="sheet-card overflow-hidden p-3">
                {item.video ? (
                  <video src={item.src} aria-label={item.alt} controls muted playsInline preload="metadata" className="mx-auto max-h-[70vh]" />
                ) : (
                  <img src={item.src} alt={item.alt} loading="lazy" className="mx-auto max-h-[80vh] max-w-full" />
                )}
                <figcaption className="px-1 pt-3 text-sm text-dim">{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default function Project() {
  const { id } = useParams()
  const project = projects.find((p) => p.id === id)
  if (!project) {
    return (
      <p className="py-16">
        No such simulation. <Link to="/illustrative-simulations" className="underline">Back to the list</Link>
      </p>
    )
  }
  return <Sheet key={project.id} project={project} />
}

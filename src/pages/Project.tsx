import { Link, useParams } from 'react-router'
import { projects, type Project as ProjectData } from '../data/projects'
import ParkingStory from '../parking/Story'
import TruckStory from '../truck/Story'
import UavStory from '../story/Story'

function Sheet({ project }: { project: ProjectData }) {
  return (
    <main className="py-8">
      <Link to="/" className="font-mono text-xs text-dim">← All sheets</Link>

      <div className="mt-4 grid border border-line font-mono text-xs sm:grid-cols-[2fr_1fr_1fr]">
        <div className="p-3">
          <div className="text-cyan">{project.figure}</div>
          <h1 className="font-sans text-2xl font-semibold">{project.title}</h1>
        </div>
        <div className="border-t border-line p-3 sm:border-t-0 sm:border-l">
          <div className="text-dim">ROLE</div>
          {project.role}
          <div className="mt-2 text-dim">DATES</div>
          {project.dates}
        </div>
        <div className="border-t border-line p-3 sm:border-t-0 sm:border-l">
          <div className="text-dim">STACK</div>
          {project.stack.join(' · ')}
        </div>
      </div>

      <p className="my-6 max-w-2xl text-dim">{project.summary}</p>

      {project.id === 'parking' ? <ParkingStory key="parking" /> : project.id === 'truck-rumble' ? <TruckStory key="truck" /> : <UavStory key="uav" />}

      <section className="mt-10">
        <h2 className="font-mono text-sm text-cyan">MY PART</h2>
        <ul className="mt-3 max-w-2xl list-disc space-y-1 pl-5 text-dim">
          {project.contribution.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {project.note && <p className="mt-4 max-w-2xl text-sm text-dim">{project.note}</p>}
      </section>

      {project.media.map((item) => (
        <figure key={item.src} className="mt-10 border border-line p-2">
          {item.video ? (
            <video src={item.src} aria-label={item.alt} controls muted playsInline preload="metadata" className="mx-auto max-h-[70vh]" />
          ) : (
            <img src={item.src} alt={item.alt} loading="lazy" className="mx-auto max-h-[80vh] max-w-full" />
          )}
          <figcaption className="pt-2 font-mono text-xs text-dim">{item.caption}</figcaption>
        </figure>
      ))}
    </main>
  )
}

export default function Project() {
  const { id } = useParams()
  const project = projects.find((p) => p.id === id)
  if (!project) {
    return (
      <p className="py-16">
        No such sheet. <Link to="/" className="underline">Back to the index</Link>
      </p>
    )
  }
  return <Sheet key={project.id} project={project} />
}

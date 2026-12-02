import { lazy, useCallback, useEffect, useState, type ReactNode } from 'react'
import { FLAG_AFTER, LANES } from '../sim/traffic'
import { chapters, droneParts } from './chapters'
import Explorer from './Explorer'
import Stage from './Stage'
import type { Store } from './state'
import { useReducedMotion, useStore } from './useStore'

const World = lazy(() => import('./World'))

function Inspector({ store, onChange }: { store: Store; onChange: () => void }) {
  const selection = store.selection
  if (!selection) return null
  let title = ''
  let rows: [string, string][] = []
  let note = ''
  if (selection.type === 'part') {
    title = droneParts[selection.id].label
    note = droneParts[selection.id].detail
  } else {
    const v = store.traffic.vehicles.find((c) => c.id === selection.id)
    if (!v) {
      title = `Vehicle ${selection.id}`
      note = 'It has left the model.'
    } else {
      const lane = LANES[v.lane]
      title = `Vehicle ${v.id}`
      rows = [
        ['Class', v.kind],
        ['Speed', `${Math.round(v.speed * 3.6)} km/h`],
        ['Heading', lane.dx ? (lane.dx > 0 ? 'east' : 'west') : lane.dz > 0 ? 'south' : 'north'],
        ['In drone view', v.seen ? 'yes' : 'no'],
        ['Confidence', v.seen ? v.confidence.toFixed(2) : '—'],
        ['Tracked for', v.seen ? `${v.trackedFor.toFixed(1)} s` : '—'],
        ['Status', v.violation ? `flagged: ${v.violation}` : v.dwell > 0 ? `waiting, flags at ${FLAG_AFTER} s` : 'normal'],
      ]
      note = 'Values come from this illustrative simulation, not from the real model.'
    }
  }
  return (
    <aside className="hud w-64" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-amber">{title}</h3>
        <button
          type="button"
          aria-label="Close details"
          className="cursor-pointer text-dim"
          onClick={() => {
            store.selection = null
            store.follow = false
            onChange()
          }}
        >
          ✕
        </button>
      </div>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-dim">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-dim">{note}</p>
      {store.explore && selection.type === 'vehicle' && (
        <button
          type="button"
          className="btn mt-2 w-full"
          aria-pressed={store.follow}
          onClick={() => {
            store.follow = !store.follow
            onChange()
          }}
        >
          {store.follow ? 'Stop following' : 'Follow this vehicle'}
        </button>
      )}
    </aside>
  )
}

function Dashboard({ store }: { store: Store }) {
  const seen = store.traffic.vehicles.filter((v) => v.seen)
  return (
    <aside className="hud w-64">
      <h3 className="text-cyan">Concept dashboard</h3>
      <p className="text-dim">In view now: {seen.length}</p>
      {(['car', 'van', 'truck', 'bus'] as const).map((kind) => {
        const count = seen.filter((v) => v.kind === kind).length
        return (
          <div key={kind} className="mt-1 flex items-center gap-2">
            <span className="w-10 text-dim">{kind}</span>
            <span className="h-2 bg-cyan" style={{ width: `${count * 9}px` }} />
            <span>{count}</span>
          </div>
        )
      })}
      <h4 className="mt-3 text-dim">Recent events</h4>
      <ul>
        {store.traffic.events.slice(0, 4).map((e) => (
          <li key={e.id}>
            ID {e.id} {e.kind}: <span className="text-amber">{e.type}</span>
          </li>
        ))}
        {!store.traffic.events.length && <li className="text-dim">none yet</li>}
      </ul>
    </aside>
  )
}

const KEYS: Record<string, [number, number]> = {
  w: [0, -3], s: [0, 3], a: [-3, 0], d: [3, 0],
  arrowup: [0, -3], arrowdown: [0, 3], arrowleft: [-3, 0], arrowright: [3, 0],
}

function Controls({ store, onChange, onExit }: { store: Store; onChange: () => void; onExit: () => void }) {
  const set = (change: () => void) => () => {
    change()
    onChange()
  }
  const move = (dx: number, dz: number) =>
    set(() => {
      store.drone.x = Math.max(-40, Math.min(40, store.drone.x + dx))
      store.drone.z = Math.max(-28, Math.min(28, store.drone.z + dz))
    })

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      // let the altitude slider keep its own arrow keys
      if (e.target instanceof HTMLInputElement) return
      const step = KEYS[e.key.toLowerCase()]
      if (step) {
        e.preventDefault()
        move(...step)()
      }
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  })

  return (
    <div className="hud flex max-w-full flex-wrap items-end justify-center gap-x-5 gap-y-2">
      <div>
        <div className="text-dim">TIME</div>
        <div className="flex gap-1">
          {([[0, 'Pause'], [0.25, '¼×'], [1, '1×'], [3, '3×']] as const).map(([speed, name]) => (
            <button key={name} type="button" className="btn" aria-pressed={store.speed === speed} onClick={set(() => (store.speed = speed))}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-dim">SHOW</div>
        <div className="flex gap-1">
          {(['boxes', 'trails', 'rules'] as const).map((layer) => (
            <button key={layer} type="button" className="btn" aria-pressed={store.layers[layer]} onClick={set(() => (store.layers[layer] = !store.layers[layer]))}>
              {layer}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="text-dim">ALTITUDE {Math.round(store.drone.alt)} m</span>
        <input
          type="range"
          min={14}
          max={48}
          value={store.drone.alt}
          onChange={(e) => set(() => (store.drone.alt = Number(e.target.value)))()}
          className="block w-36 accent-amber"
        />
      </label>
      <div>
        <div className="text-dim">FLY (WASD)</div>
        <div className="flex gap-1">
          <button type="button" className="btn" aria-label="Fly west" onClick={move(-4, 0)}>←</button>
          <button type="button" className="btn" aria-label="Fly north" onClick={move(0, -4)}>↑</button>
          <button type="button" className="btn" aria-label="Fly south" onClick={move(0, 4)}>↓</button>
          <button type="button" className="btn" aria-label="Fly east" onClick={move(4, 0)}>→</button>
        </div>
      </div>
      <button type="button" className="btn text-amber" onClick={onExit}>
        Back to steps
      </button>
    </div>
  )
}

const TRY = [
  'Scroll through the pipeline, or play the tour',
  'Click any vehicle to see what the system knows about it',
  'Explore freely: fly the drone, change speed and layers',
]

/** a live line under the explanation, tied to what the current step shows */
function Live({ store, id }: { store: Store; id: string }) {
  const seen = store.traffic.vehicles.filter((v) => v.seen)
  if (id === 'detection' || id === 'tracking') {
    return <p>In the drone's view now: {seen.length} vehicles</p>
  }
  if (id === 'violation' || id === 'dashboard') {
    const e = store.traffic.events[0]
    return <p>{e ? <>Last flag: ID {e.id} ({e.kind}), <span className="text-amber">{e.type}</span></> : 'No flags yet. Give it a few seconds.'}</p>
  }
  return null
}

export default function UavStory({ aside }: { aside?: ReactNode }) {
  const reducedMotion = useReducedMotion()
  const store = useStore(reducedMotion)
  const [, setTick] = useState(0)
  const refresh = useCallback(() => setTick((n) => n + 1), [])

  return (
    <Explorer
      chapters={chapters}
      tryList={TRY}
      aside={aside}
      onProgress={(progress) => void (store.progress = progress)}
      onStep={(index) => {
        if (store.selection?.type === 'part' && chapters[index].id !== 'drone') store.selection = null
      }}
      onExplore={(on) => {
        store.explore = on
        store.follow = false
        if (!on) store.speed = reducedMotion ? 0 : 1
      }}
      actions={
        reducedMotion && (
          <button type="button" className="btn" onClick={() => { store.speed = store.speed ? 0 : 1; refresh() }}>
            Play / pause traffic
          </button>
        )
      }
      stage={
        <Stage poster="/media/posters/city.png" alt="Miniature model of a road junction">
          {(active) => <World store={store} reducedMotion={reducedMotion} active={active} onSelect={refresh} />}
        </Stage>
      }
      live={({ step, explore }) => !explore && <Live store={store} id={chapters[step].id} />}
      hud={({ step, explore }) => (
        <>
          <Inspector store={store} onChange={refresh} />
          {!explore && !store.selection && chapters[step].planned && (
            <div>
              <Dashboard store={store} />
            </div>
          )}
        </>
      )}
      controls={(api) => <Controls store={store} onChange={refresh} onExit={api.exit} />}
    />
  )
}

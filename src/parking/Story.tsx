import { lazy, useEffect, useState, type ReactNode } from 'react'
import Explorer, { type ExplorerApi } from '../story/Explorer'
import Stage from '../story/Stage'
import { useReducedMotion } from '../story/useStore'
import { chapters, espParts } from './chapters'
import { createParking, SLOTS } from './sim'
import type { Store } from './state'

const World = lazy(() => import('./World'))

function Serial({ store }: { store: Store }) {
  const { log, scans, published, lost } = store.parking
  return (
    <aside className="hud w-[26rem]">
      <div className="flex justify-between gap-3">
        <span>readings {scans}</span>
        <span className="text-cyan">sent {published}</span>
        <span className="text-amber">lost {lost}</span>
      </div>
      <div className="mt-1 h-28 overflow-hidden border-t border-line pt-1 text-[11px]">
        {log.slice(-6).map((l) => (
          <div key={l.n} className={`truncate ${l.tone === 'sent' ? 'text-cyan' : l.tone === 'error' ? 'text-amber' : 'text-dim'}`}>
            {l.text}
          </div>
        ))}
        {!log.length && <div className="text-dim">Serial monitor: waiting for a change…</div>}
      </div>
    </aside>
  )
}

function Controls({ store, api }: { store: Store; api: ExplorerApi }) {
  const [, setTick] = useState(0)
  const set = (change: () => void) => () => {
    change()
    setTick((n) => n + 1)
  }
  const p = store.parking
  return (
    <div className="hud flex max-h-[45svh] max-w-full flex-wrap items-end justify-center gap-x-5 gap-y-2 overflow-auto">
      <div>
        <div className="text-dim">PARK</div>
        <div className="flex gap-1">
          {SLOTS.map((slot, i) => (
            <button key={slot.id} type="button" className="btn" aria-pressed={p.slots[i].goal > 0.5} onClick={set(() => p.park(i, p.slots[i].goal <= 0.5))}>
              {slot.id}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-dim">TIME</div>
        <div className="flex gap-1">
          {([[0, 'Pause'], [0.25, '¼×'], [1, '1×']] as const).map(([speed, name]) => (
            <button key={name} type="button" className="btn" aria-pressed={store.speed === speed} onClick={set(() => (store.speed = speed))}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="btn text-amber" onClick={api.exit}>
        Back to steps
      </button>
    </div>
  )
}

const TRY = [
  'Scroll to follow one message from sensor to screen',
  'Drag a car into a slot, or click it, at any step',
  'Explore freely: park cars and slow down time',
]

export default function ParkingStory({ aside }: { aside?: ReactNode }) {
  const reducedMotion = useReducedMotion()
  const [store] = useState<Store>(() => ({
    parking: createParking(),
    progress: 0,
    explore: false,
    speed: 1,
    part: null,
  }))
  const [id, setId] = useState('overview')
  const [demo, setDemo] = useState('')
  const [, setTick] = useState(0)

  // a few chapters move a car on their own, and say so, so nothing happens unexplained
  useEffect(() => {
    const p = store.parking
    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (ms: number, note: string, run: () => void) =>
      timers.push(
        setTimeout(() => {
          if (store.explore) return
          setDemo(note)
          run()
        }, ms),
      )
    setDemo('')
    if (id === 'sensing') {
      at(1200, 'Demo: a car drives into B10', () => p.park(1, true))
      at(9000, '', () => undefined)
    }
    if (id === 'change') {
      at(500, 'B10 stays parked: it is read again and again, and nothing is sent', () => p.park(1, true))
      at(9000, 'Demo: the car leaves B10, so one message goes out', () => p.park(1, false))
    }
    if (id === 'cloud' || id === 'dashboard') {
      const slot = id === 'cloud' ? 2 : 3
      const name = SLOTS[slot].id
      const toggle = () => at(0, `Demo: a car ${p.slots[slot].goal > 0.5 ? 'leaves' : 'drives into'} ${name}`, () => p.park(slot, p.slots[slot].goal <= 0.5))
      toggle()
      const timer = setInterval(toggle, 7000)
      return () => {
        clearInterval(timer)
        timers.forEach(clearTimeout)
      }
    }
    return () => timers.forEach(clearTimeout)
  }, [id, store])

  return (
    <Explorer
      chapters={chapters}
      tryList={TRY}
      aside={aside}
      onProgress={(progress) => void (store.progress = progress)}
      onStep={(index) => {
        const next = chapters[index].id
        if (next !== 'esp32') store.part = null
        setId(next)
      }}
      onExplore={(on) => {
        store.explore = on
        setDemo('')
      }}
      stage={
        <Stage poster="/media/posters/parking.png" alt="Tabletop model of the smart parking prototype">
          {(active) => <World store={store} reducedMotion={reducedMotion} active={active} onSelect={() => setTick((n) => n + 1)} />}
        </Stage>
      }
      live={({ explore }) => !explore && demo && <p className="text-amber">● {demo}</p>}
      hud={({ step, explore }) => {
        const current = chapters[step].id
        const part = store.part ? espParts[store.part] : null
        return (
          <>
            {part && (
              <aside className="hud w-64" aria-live="polite">
                <h3 className="text-amber">{part.label}</h3>
                <p className="mt-1 text-dim">{part.detail}</p>
              </aside>
            )}
            <div className="hidden flex-col items-end gap-2 min-[1100px]:flex">
              {(explore || current === 'change' || current === 'cloud') && <Serial store={store} />}
            </div>
          </>
        )
      }}
      controls={(api) => <Controls store={store} api={api} />}
    />
  )
}

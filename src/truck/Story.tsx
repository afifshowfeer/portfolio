import { lazy, useCallback, useState, type ReactNode } from 'react'
import { RPM_LIMIT } from '../rumble/truck'
import Explorer from '../story/Explorer'
import Stage from '../story/Stage'
import { useReducedMotion } from '../story/useStore'
import { chapters } from './chapters'
import { createStore, startScript, type Store } from './state'

const World = lazy(() => import('./World'))

/** engine speed as a dial, with the governor's red zone */
function Gauge({ store }: { store: Store }) {
  const { truck } = store
  const sweep = 240
  const start = 150
  const point = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180
    return `${60 + r * Math.cos(a)} ${60 + r * Math.sin(a)}`
  }
  const arc = (from: number, to: number, r: number) =>
    `M ${point(start + from * sweep, r)} A ${r} ${r} 0 ${(to - from) * sweep > 180 ? 1 : 0} 1 ${point(start + to * sweep, r)}`
  const k = Math.min(1, truck.rpm / RPM_LIMIT)
  return (
    <aside className="hud w-44" aria-label={`Engine speed ${Math.round(truck.rpm)} rpm`}>
      <svg viewBox="0 0 120 100" className="w-full">
        <path d={arc(0, 1, 46)} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="8" />
        <path d={arc(0.95, 1, 46)} fill="none" stroke="#ff4d4d" strokeWidth="8" />
        {k > 0.01 && <path d={arc(0, k, 46)} fill="none" stroke="#ffb020" strokeWidth="8" />}
        <text x="60" y="62" textAnchor="middle" fontSize="22" fill="#e4f1ff" fontFamily="ui-monospace, monospace">
          {Math.round(truck.rpm)}
        </text>
        <text x="60" y="78" textAnchor="middle" fontSize="9" fill="#8fadcc" fontFamily="ui-monospace, monospace">
          rpm
        </text>
        <text x="60" y="96" textAnchor="middle" fontSize="11" fill="#e4f1ff" fontFamily="ui-monospace, monospace">
          gear {truck.gear === 0 ? 'N' : truck.gear} · {Math.round(truck.speed * 3.6)} km/h
        </text>
      </svg>
    </aside>
  )
}

/** the two halves of a gear shift, lit as each happens */
function Shift({ store }: { store: Store }) {
  const lit = (v: number, colour: string) => ({ background: `rgb(${colour} / ${0.08 + 0.5 * v})`, borderColor: `rgb(${colour})` })
  return (
    <aside className="hud flex w-44 flex-col gap-1">
      <span className="text-dim">Each shift</span>
      <span className="border px-2 py-1 text-ink" style={lit(store.lamp.left, '255 176 32')}>1 · clunk on the left</span>
      <span className="border px-2 py-1 text-ink" style={lit(store.lamp.right, '56 214 255')}>2 · tick on the right</span>
    </aside>
  )
}

const TRY = [
  'Scroll through the moments: idle, driving, engine start and gear change',
  'Compare the two sides: big waves on the left, small on the right',
  'Or play the tour and watch each one in turn',
]

export default function TruckStory({ aside }: { aside?: ReactNode }) {
  const reducedMotion = useReducedMotion()
  const [store] = useState(() => createStore(reducedMotion))
  const [, setTick] = useState(0)
  const redraw = useCallback(() => setTick((n) => n + 1), [])

  return (
    <Explorer
      chapters={chapters}
      tryList={TRY}
      aside={aside}
      onProgress={(progress) => void (store.progress = progress)}
      onStep={(index) => {
        const chapter = chapters[index]
        if (chapter.id === store.script) return
        store.factor = chapter.speed
        startScript(store, chapter.id)
      }}
      actions={
        reducedMotion && (
          <button type="button" className="btn" onClick={() => { store.speed = store.speed ? 0 : 1; redraw() }}>
            Play / pause
          </button>
        )
      }
      stage={
        <Stage poster="/media/posters/truck.png" alt="A truck with a game controller floating above it">
          {(active) => <World store={store} reducedMotion={reducedMotion} active={active} />}
        </Stage>
      }
      live={({ step }) => {
        const chapter = chapters[step]
        if (!chapter.pad) return null
        const { truck } = store
        return (
          <>
            <p>
              {truck.engineOn ? `${Math.round(truck.rpm)} rpm` : 'engine off'} · gear {truck.gear === 0 ? 'N' : truck.gear} · {Math.round(truck.speed * 3.6)} km/h
              {chapter.speed < 1 && <span className="text-cyan"> · slow motion {chapter.speed}×</span>}
            </p>
            {store.caption && <p className="text-amber" aria-live="polite">● {store.caption}</p>}
          </>
        )
      }}
      hud={({ step }) => {
        const id = chapters[step].id
        return (
          <div className="hidden flex-col items-end gap-2 sm:flex">
            {(id === 'travel' || id === 'start' || id === 'gear') && <Gauge store={store} />}
            {id === 'gear' && <Shift store={store} />}
          </div>
        )
      }}
    />
  )
}

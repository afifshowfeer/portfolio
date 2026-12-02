import { Html, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { AXLES } from '../rumble/truck'
import { Lighting, pose, SceneControls, shadows, useSceneControls, useViewShift } from '../story/shared'
import { chapters } from './chapters'
import { advance, type Store } from './state'

const AMBER = '#ffb020'
const CYAN = '#38d6ff'
const LOOP = 240
const PITCH_SHOW = 2.5
/** where the controller floats, and how large it is drawn */
const PAD = new THREE.Vector3(0.5, 11.8, 0)
const PAD_SCALE = 2.0

export interface WorldProps {
  store: Store
  reducedMotion: boolean
  active?: boolean
}

type Assets = THREE.Group

const copy = (assets: Assets, name: string) => {
  const node = assets.getObjectByName(name)
  if (!node) throw new Error(`missing model part: ${name}`)
  return shadows(node.clone(true))
}

const wrap = (xw: number, s: number) => ((((xw - s) % LOOP) + LOOP) % LOOP) - LOOP / 2

/** the road, the verges and the trees going by */
function Roadside({ store, assets }: { store: Store; assets: Assets }) {
  const group = useRef<THREE.Group>(null)
  const dashes = useRef<THREE.InstancedMesh>(null)
  const things = useMemo(() => {
    let seed = 7
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const trees = Array.from({ length: 34 }, () => {
      const object = copy(assets, 'tree')
      object.scale.setScalar(0.8 + random() * 0.8)
      return { xw: random() * LOOP, z: -(15 + random() * 28), object }
    })
    const posts = Array.from({ length: 24 }, (_, i) => ({ xw: i * 10, z: 5.6, object: copy(assets, 'post') }))
    const bumps = Array.from({ length: 5 }, () => copy(assets, 'bump'))
    return { trees, posts, bumps }
  }, [assets])

  const matrix = useMemo(() => new THREE.Matrix4(), [])
  useFrame(() => {
    const { truck } = store
    const s = truck.s
    if (group.current) group.current.rotation.z = -truck.pitch * PITCH_SHOW
    for (const t of things.trees) t.object.position.set(wrap(t.xw, s), 0, t.z)
    for (const p of things.posts) p.object.position.set(wrap(p.xw, s), 0, p.z)
    // speed bumps coming up the road
    things.bumps.forEach((object, i) => {
      const bump = truck.bumps[i]
      object.visible = !!bump
      if (bump) object.position.set(bump.at - s, 0, 0)
    })
    if (dashes.current) {
      for (let i = 0; i < 40; i++) {
        matrix.makeTranslation(wrap(i * 6, s), 0.03, 0)
        dashes.current.setMatrixAt(i, matrix)
      }
      dashes.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group ref={group}>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#6f8f4e" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[600, 9]} />
        <meshStandardMaterial color="#3b3e44" roughness={0.95} />
      </mesh>
      {[-4.2, 4.2].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.02, z]}>
          <planeGeometry args={[600, 0.16]} />
          <meshStandardMaterial color="#e9e6da" />
        </mesh>
      ))}
      <instancedMesh ref={dashes} args={[undefined, undefined, 40]}>
        <boxGeometry args={[3, 0.04, 0.16]} />
        <meshStandardMaterial color="#e2b33c" />
      </instancedMesh>
      {[...things.trees, ...things.posts].map((t, i) => (
        <primitive key={i} object={t.object} />
      ))}
      {things.bumps.map((object, i) => (
        <primitive key={`b${i}`} object={object} />
      ))}
      {/* distant hills */}
      {[-70, -30, 20, 70].map((x, i) => (
        <mesh key={x} position={[x, 4, -80 - (i % 2) * 25]}>
          <coneGeometry args={[34 + i * 6, 22 + i * 4, 6]} />
          <meshStandardMaterial color={i % 2 ? '#5a7a52' : '#6b8860'} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function Truck({ store, assets }: { store: Store; assets: Assets }) {
  const body = useRef<THREE.Group>(null)
  const model = useMemo(() => {
    const items = [copy(assets, 'tractor'), copy(assets, 'trailer')]
    const rims: { pivot: THREE.Group; wheel: THREE.Object3D; axle: number; sign: number }[] = []
    AXLES.forEach((x, axle) => {
      for (const side of [-1, 1]) {
        // the near side is turned round so the bolted face looks outward
        const pivot = new THREE.Group()
        pivot.position.set(x, 0.5, side * 1.05)
        pivot.rotation.y = side > 0 ? Math.PI : 0
        const wheel = copy(assets, 'wheel')
        pivot.add(wheel)
        rims.push({ pivot, wheel, axle, sign: side > 0 ? 1 : -1 })
      }
    })
    return { items, rims }
  }, [assets])

  useFrame((state) => {
    const { truck, out } = store
    // the whole truck trembles with the engine: the left motor's beat, and the right one's clatter
    const t = state.clock.elapsedTime
    const shake = truck.engineOn
      ? out.motorLeft * 0.03 * Math.sin(out.beatPhase * Math.PI * 2) + out.motorRight * 0.008 * Math.sin(t * 61)
      : 0
    const avg = truck.deflection.reduce((a, b) => a + b, 0) / truck.deflection.length
    body.current?.position.set(0, shake + avg * 0.5, 0)
    for (const { pivot, wheel, axle, sign } of model.rims) {
      pivot.position.y = 0.5 + truck.deflection[axle]
      wheel.rotation.z = sign * truck.wheelAngle
    }
  })

  return (
    <group>
      <group ref={body}>
        {model.items.map((item, i) => (
          <primitive key={i} object={item} />
        ))}
      </group>
      {model.rims.map(({ pivot }, i) => (
        <primitive key={i} object={pivot} />
      ))}
    </group>
  )
}

/** puffs of exhaust: a few at idle, more under power, and a burst when the engine catches */
function Exhaust({ store }: { store: Store }) {
  const puffs = useRef<{ mesh: THREE.Mesh | null; age: number; live: boolean }[]>(
    Array.from({ length: 18 }, () => ({ mesh: null, age: 0, live: false })),
  )
  const clock = useRef(0)
  const last = useRef('')

  useFrame(() => {
    const { truck, out } = store
    const dt = store.dt
    const spawn = () => {
      const free = puffs.current.find((p) => !p.live)
      if (!free?.mesh) return
      free.live = true
      free.age = 0
      free.mesh.position.set(1.5 + Math.random() * 0.1, 4.45, 1.2 + Math.random() * 0.1)
    }
    if (out.state !== last.current) {
      if (out.state === 'catch') for (let i = 0; i < 6; i++) spawn()
      last.current = out.state
    }
    if (truck.engineOn && truck.speed < 3 && dt > 0) {
      clock.current += dt
      const every = 0.8 - truck.controls.throttle * 0.5
      if (clock.current > every) {
        clock.current = 0
        spawn()
      }
    }
    for (const p of puffs.current) {
      if (!p.live || !p.mesh) continue
      p.age += dt
      p.mesh.position.x -= (truck.speed * 0.5 + 0.35) * dt
      p.mesh.position.y += 0.9 * dt
      const k = p.age / 1.8
      p.mesh.scale.setScalar(0.22 + k * 0.7)
      ;(p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.38 * (1 - k))
      if (k >= 1) {
        p.live = false
        p.mesh.visible = false
      } else p.mesh.visible = true
    }
  })

  return (
    <>
      {puffs.current.map((_, i) => (
        <mesh key={i} ref={(m) => void (puffs.current[i].mesh = m)} visible={false}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial color="#aab1ba" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}

/** the pad, standing face-on above the truck, trembling with the two motors */
function Pad({ store, assets, reducedMotion }: WorldProps & { assets: Assets }) {
  const group = useRef<THREE.Group>(null)
  const scale = useRef(0)
  const pad = useMemo(() => copy(assets, 'pad'), [assets])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const wanted = chapters[Math.round(store.progress)].pad
    scale.current = reducedMotion ? +wanted : THREE.MathUtils.damp(scale.current, wanted ? 1 : 0, 5, delta)
    g.visible = scale.current > 0.02
    g.scale.setScalar(Math.max(scale.current, 0.001) * PAD_SCALE)
    if (!g.visible) return

    const { out } = store
    const t = state.clock.elapsedTime
    const bob = reducedMotion ? 0 : Math.sin(t * 1.1) * 0.1
    // a chug on the left tilts the pad; the right motor adds a fine tremble
    g.position.set(PAD.x + out.motorRight * 0.025 * Math.sin(t * 58), PAD.y + bob + out.motorLeft * 0.06 * Math.sin(out.beatPhase * Math.PI * 2), PAD.z)
    g.rotation.set(Math.PI / 2, 0, (out.motorLeft - out.motorRight) * 0.03 * Math.sin(out.beatPhase * Math.PI * 2))
  })

  return (
    <group ref={group}>
      <primitive object={pad} />
    </group>
  )
}

/** names for the two sides, set below the grips */
function Labels({ store }: { store: Store }) {
  const width = useThree((state) => state.size.width)
  const [shown, setShown] = useState(false)
  useFrame(() => {
    const show = chapters[Math.round(store.progress)].pad
    if (show !== shown) setShown(show)
  })
  if (!shown || width < 600) return null
  return (
    <>
      <Html position={[PAD.x - 1.55 * PAD_SCALE, PAD.y - 4.3, 0.5]} center zIndexRange={[5, 0]}>
        <div className="hud whitespace-nowrap text-center" style={{ color: AMBER }}>
          Left: engine block<br />big waves
        </div>
      </Html>
      <Html position={[PAD.x + 1.55 * PAD_SCALE, PAD.y - 4.3, 0.5]} center zIndexRange={[5, 0]}>
        <div className="hud whitespace-nowrap text-center" style={{ color: CYAN }}>
          Right: combustion + road<br />small waves
        </div>
      </Html>
    </>
  )
}

const RINGS = 26
const SIDES = [
  { key: 'left' as const, color: AMBER, ox: -1.55, speed: 2.7, life: 1.8, r0: 1.0 },
  { key: 'right' as const, color: CYAN, ox: 1.55, speed: 1.5, life: 1.4, r0: 1.0 },
]

/**
 * Waves spreading from each grip. A ring is sent out every 70 ms carrying the strength of that
 * moment, so a beat is a bright bold ring and the gaps between beats are faint ones. The left
 * motor's waves are big and bold, the right motor's small and fine.
 */
function Waves({ store }: { store: Store }) {
  // thin, medium and bold rings: a strong moment draws a bold one
  const geometries = useMemo(() => [0.99, 0.965, 0.93].map((inner) => new THREE.RingGeometry(inner, 1, 120)), [])
  const sets = useMemo(
    () =>
      SIDES.map((side) => ({
        side,
        rings: Array.from({ length: RINGS }, () => {
          const material = new THREE.MeshBasicMaterial({ color: side.color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
          const mesh = new THREE.Mesh(geometries[0], material)
          mesh.visible = false
          return { mesh, age: 0, value: 0, speed: 1, live: false }
        }),
        clock: 0,
        peak: 0,
      })),
    [geometries],
  )

  useFrame(() => {
    const { out } = store
    const dt = store.dt
    const show = chapters[Math.round(store.progress)].pad
    for (const set of sets) {
      const { side } = set
      const value = side.key === 'left' ? out.left : out.right
      if (show && dt > 0) {
        set.peak = Math.max(set.peak, value)
        set.clock += dt
        if (set.clock >= 0.07) {
          set.clock = 0
          const free = set.rings.find((r) => !r.live)
          if (free) {
            free.live = true
            free.age = 0
            free.value = set.peak
            // a stronger moment travels further
            free.speed = 0.6 + 0.8 * set.peak
            free.mesh.geometry = geometries[set.peak > 0.62 ? 2 : set.peak > 0.4 ? 1 : 0]
          }
          set.peak = value
        }
      }
      for (const r of set.rings) {
        if (!r.live) continue
        r.age += dt
        const k = r.age / side.life
        if (k >= 1 || !show) {
          r.live = false
          r.mesh.visible = false
          continue
        }
        const radius = (side.r0 + r.age * side.speed * r.speed) * PAD_SCALE * 0.5
        r.mesh.visible = true
        r.mesh.position.set(PAD.x + side.ox * PAD_SCALE, PAD.y - 0.85 * PAD_SCALE, PAD.z - 0.6)
        r.mesh.scale.set(radius, radius, 1)
        ;(r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.12 + 1.0 * Math.pow(r.value, 1.25)) * Math.pow(1 - k, 1.1)
      }
    }
  })

  return (
    <>
      {sets.flatMap((s) => s.rings).map((r, i) => (
        <primitive key={i} object={r.mesh} />
      ))}
    </>
  )
}

function Director({ store, reducedMotion }: WorldProps) {
  const { camera, size } = useThree()
  const look = useRef(new THREE.Vector3())
  const goal = useRef(new THREE.Vector3())
  const aim = useRef(new THREE.Vector3())
  const view = useSceneControls()
  useViewShift(false)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    advance(store, dt)
    // the visitor is holding their own view of this checkpoint
    if (view.holding(store.progress)) {
      look.current.copy(view.controls.current!.target)
      return
    }
    const p = pose(chapters, store.progress)
    const fit = Math.max(1, 1.45 / (size.width / size.height))
    aim.current.set(...p.target)
    goal.current.set(...p.camera).sub(aim.current).multiplyScalar(fit).add(aim.current)
    const k = reducedMotion ? 1 : 1 - Math.exp(-4 * dt)
    camera.position.lerp(goal.current, k)
    look.current.lerp(aim.current, k)
    camera.lookAt(look.current)
    view.follow(look.current)
  })
  return (
    <SceneControls
      explore={false}
      controls={view.controls}
      look={look.current}
      onGrab={() => view.grab(store.progress)}
      minDistance={6}
      maxDistance={120}
    />
  )
}

function Scene(props: WorldProps) {
  const { scene } = useGLTF('/models/truck.glb', false, false)
  const three = useThree()
  useEffect(() => {
    three.scene.fog = new THREE.Fog('#3a3e46', 80, 200)
    return () => void (three.scene.fog = null)
  }, [three.scene])

  return (
    <>
      <Director {...props} />
      <Lighting extent={30} />
      <Roadside store={props.store} assets={scene} />
      <Truck store={props.store} assets={scene} />
      <Exhaust store={props.store} />
      <Pad {...props} assets={scene} />
      <Waves store={props.store} />
      <Labels store={props.store} />
    </>
  )
}

export default function World(props: WorldProps) {
  return (
    <Canvas shadows dpr={[1, 1.75]} frameloop={props.active === false ? 'never' : 'always'} camera={{ fov: 32, position: [13, 3.8, 18], near: 0.5, far: 700 }}>
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  )
}

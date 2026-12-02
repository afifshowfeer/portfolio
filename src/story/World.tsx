import { Html, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { footprint, LANES, PARK_FOR, SIZE, type Vehicle } from '../sim/traffic'
import { chapters, droneParts } from './chapters'
import { cursor, Lighting, pose, SceneControls, setSceneCursor, shadows, useSceneControls, useViewShift } from './shared'
import type { Store } from './state'

const CYAN = '#38d6ff'
const AMBER = '#ffb020'
const RED = '#ff4d4d'
const DRONE_SCALE = 4

export interface WorldProps {
  store: Store
  reducedMotion: boolean
  /** home page: slow orbit with detection boxes, no interaction */
  hero?: boolean
  active?: boolean
  onSelect?: () => void
}

const droneAt = (progress: number) => {
  const { a, b, mix } = pose(chapters, progress)
  return { x: mix(a.drone.x, b.drone.x), z: mix(a.drone.z, b.drone.z), alt: mix(a.drone.alt, b.drone.alt) }
}

const layersFor = (store: Store, hero?: boolean) => {
  if (hero) return { drone: true, footprint: true, boxes: true, trails: true, rules: true }
  if (store.explore) return { drone: true, footprint: true, ...store.layers }
  return pose(chapters, store.progress).nearest.show
}

function City() {
  const { scene } = useGLTF('/models/city.glb', false, false)
  const city = useMemo(() => shadows(scene.clone(true)), [scene])
  return <primitive object={city} />
}

/** [x, z, face offset x, face offset z, road] */
const MASTS = [
  [-7.6, -7.7, -0.32, 0, 'main'],
  [7.6, 7.7, 0.32, 0, 'main'],
  [-4.4, 11, 0, 0.32, 'cross'],
  [4.4, -14, 0, -0.32, 'cross'],
] as const
const LAMPS = [RED, AMBER, '#3dff8b']

function Signals({ store }: { store: Store }) {
  const materials = useMemo(
    () => MASTS.map(() => LAMPS.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))),
    [],
  )
  useFrame(() => {
    MASTS.forEach((mast, i) => {
      const lit = { red: 0, yellow: 1, green: 2 }[store.traffic.light(mast[4])]
      materials[i].forEach((m, k) => m.color.set(LAMPS[k]).multiplyScalar(k === lit ? 1 : 0.12))
    })
  })
  return (
    <>
      {MASTS.map(([x, z, ox, oz], i) => (
        <group key={i} position={[x + ox, 4.85, z + oz]}>
          {materials[i].map((material, k) => (
            <mesh key={k} position={[0, 0.45 - k * 0.45, 0]} material={material}>
              <sphereGeometry args={[0.18, 10, 10]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}

function makeLabel() {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 64
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, depthTest: false, sizeAttenuation: false, toneMapped: false }),
  )
  sprite.scale.set(0.1, 0.02, 1)
  sprite.center.set(0.5, 0)
  sprite.renderOrder = 10
  let current = ''
  return {
    sprite,
    texture,
    write(text: string, colour: string) {
      if (text + colour === current) return
      current = text + colour
      const ctx = canvas.getContext('2d')!
      ctx.clearRect(0, 0, 320, 64)
      ctx.font = '600 34px ui-monospace, Consolas, monospace'
      const width = Math.min(320, ctx.measureText(text).width + 20)
      ctx.fillStyle = colour
      ctx.fillRect((320 - width) / 2, 8, width, 48)
      ctx.fillStyle = '#06121f'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, 160, 34)
      texture.needsUpdate = true
    },
  }
}

type VehicleProps = WorldProps & { vehicle: Vehicle; model: THREE.Object3D }

function VehicleView({ vehicle, model, store, hero, onSelect }: VehicleProps) {
  const group = useRef<THREE.Group>(null)
  const size = SIZE[vehicle.kind]
  const lane = LANES[vehicle.lane]
  const heading = Math.atan2(-lane.dz, lane.dx)

  const { body, box, boxMaterial, trail, label } = useMemo(() => {
    const body = model.clone(true)
    body.position.set(0, 0, 0)
    body.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const material = mesh.material as THREE.MeshStandardMaterial
      if (material.name === 'paint') {
        const tinted = material.clone()
        tinted.color.set(vehicle.colour)
        mesh.material = tinted
      }
    })
    shadows(body)
    const boxMaterial = new THREE.LineBasicMaterial({ color: CYAN, toneMapped: false })
    const solid = new THREE.BoxGeometry(size.len + 0.5, size.hei + 0.4, size.wid + 0.5)
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(solid), boxMaterial)
    solid.dispose()
    box.position.y = (size.hei + 0.4) / 2
    const line = new THREE.BufferGeometry()
    line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3))
    const trail = new THREE.Line(line, new THREE.LineBasicMaterial({ color: CYAN, toneMapped: false }))
    trail.frustumCulled = false
    return { body, box, boxMaterial, trail, label: makeLabel() }
  }, [model, vehicle, size])

  useEffect(
    () => () => {
      box.geometry.dispose()
      trail.geometry.dispose()
      label.texture.dispose()
    },
    [box, trail, label],
  )
  // a vehicle that drives off under the pointer leaves no stale hover behind
  useEffect(
    () => () => {
      if (store.hover !== vehicle.id) return
      store.hover = null
      setSceneCursor('')
    },
    [store, vehicle],
  )

  useFrame(({ size: view }) => {
    const g = group.current
    if (!g) return
    const shrink = THREE.MathUtils.clamp(view.width / view.height, 0.55, 1)
    label.sprite.scale.set(0.1 * shrink, 0.02 * shrink, 1)
    g.position.set(vehicle.x, 0, vehicle.z)
    // grow in and out at the ends of the road
    const edge = lane.role === 'parker' ? PARK_FOR - vehicle.waited : lane.length - vehicle.s
    g.scale.setScalar(THREE.MathUtils.clamp(Math.min(vehicle.s, edge) / 3, 0.01, 1))

    const layers = layersFor(store, hero)
    const selected = store.selection?.type === 'vehicle' && store.selection.id === vehicle.id
    const hovered = !hero && store.hover === vehicle.id
    const flagged = layers.rules && vehicle.violation
    const colour = selected || hovered ? '#ffffff' : flagged ? RED : CYAN
    box.visible = selected || hovered || (layers.boxes && vehicle.seen)
    boxMaterial.color.set(colour)
    label.sprite.visible = !hero && box.visible
    if (label.sprite.visible) {
      const confidence = Math.max(0.4, vehicle.confidence - Math.max(0, store.drone.alt - 26) * 0.006)
      let text = layers.trails ? `ID ${vehicle.id}` : `${vehicle.kind} ${confidence.toFixed(2)}`
      if (flagged) text = vehicle.violation === 'parking' ? `PARKED ${vehicle.dwell.toFixed(0)}s` : 'WRONG WAY'
      label.write(text, colour)
    }

    trail.visible = layers.trails && vehicle.seen && vehicle.trail.length > 1
    if (trail.visible) {
      const positions = trail.geometry.getAttribute('position') as THREE.BufferAttribute
      vehicle.trail.forEach(([x, z], i) => positions.setXYZ(i, x, 0.18, z))
      positions.setXYZ(vehicle.trail.length, vehicle.x, 0.18, vehicle.z)
      positions.needsUpdate = true
      trail.geometry.setDrawRange(0, vehicle.trail.length + 1)
      ;(trail.material as THREE.LineBasicMaterial).color.set(colour)
    }
  })

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (hero || e.delta > 5) return
    e.stopPropagation()
    store.selection = { type: 'vehicle', id: vehicle.id }
    onSelect?.()
  }

  return (
    <>
      <group
        ref={group}
        onClick={click}
        {...(hero ? {} : cursor('pointer', (on) => (store.hover = on ? vehicle.id : store.hover === vehicle.id ? null : store.hover)))}
      >
        <primitive object={body} rotation-y={heading} />
        <group rotation-y={heading}>
          <primitive object={box} />
        </group>
        <primitive object={label.sprite} position={[0, size.hei + 0.8, 0]} />
      </group>
      <primitive object={trail} />
    </>
  )
}

function Vehicles(props: WorldProps) {
  const { store } = props
  const { scene } = useGLTF('/models/vehicles.glb', false, false)
  const models = useMemo(() => Object.fromEntries(scene.children.map((c) => [c.name, c])), [scene])
  const [list, setList] = useState<Vehicle[]>(() => [...store.traffic.vehicles])
  const key = useRef('')
  useFrame(() => {
    const next = store.traffic.vehicles.map((v) => v.id).join()
    if (next !== key.current) {
      key.current = next
      setList([...store.traffic.vehicles])
    }
  })
  return (
    <>
      {list.map((v) => (
        <VehicleView key={v.id} {...props} vehicle={v} model={models[v.kind]} />
      ))}
    </>
  )
}

const ANCHORS: Record<string, [number, number, number]> = {
  shell: [0, 2.6, 0],
  gps: [-1.65, 2.95, 0],
  board: [0.75, 1.75, 0],
  battery: [-1.65, 1.05, 0],
  motor_1: [1.65, 0.85, -1.45],
  camera: [2.2, -1.25, 0],
}

function DroneRig({ store, reducedMotion, hero, onSelect }: WorldProps) {
  const { scene } = useGLTF('/models/drone.glb', false, false)
  const group = useRef<THREE.Group>(null)
  const spread = useRef(0)
  const [callouts, setCallouts] = useState(false)

  const { model, moving, props } = useMemo(() => {
    const model = shadows(scene.clone(true))
    const moving: { node: THREE.Object3D; base: THREE.Vector3; offset: THREE.Vector3 }[] = []
    const props: THREE.Object3D[] = []
    model.traverse((node) => {
      const offset = node.userData.explode as [number, number, number] | undefined
      if (offset) moving.push({ node, base: node.position.clone(), offset: new THREE.Vector3(...offset) })
      if (/^prop_\d$/.test(node.name)) props.push(node)
    })
    return { model, moving, props }
  }, [scene])

  // camera footprint on the ground and the cone down to it
  const cone = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3))
    const material = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.7, toneMapped: false })
    const lines = new THREE.LineSegments(geometry, material)
    lines.frustumCulled = false
    return lines
  }, [])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const { x, z, alt } = store.drone
    const layers = layersFor(store, hero)
    const bob = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.6) * 0.18 * Math.max(0, 1 - spread.current * 1.2)
    g.position.set(x, alt + bob, z)
    g.visible = layers.drone

    const target = hero || store.explore ? 0 : pose(chapters, store.progress).explode
    spread.current = reducedMotion ? target : THREE.MathUtils.damp(spread.current, target, 4, delta)
    for (const m of moving) m.node.position.copy(m.base).addScaledVector(m.offset, spread.current)
    const spin = reducedMotion ? 0 : delta * 28 * (1 - spread.current * 0.96)
    props.forEach((p, i) => (p.rotation.y += i % 2 ? spin : -spin))
    const open = spread.current > 0.8
    if (open !== callouts) setCallouts(open)

    cone.visible = layers.footprint
    const { hw, hh } = footprint(store.drone)
    const corners = [
      [x - hw, z - hh],
      [x + hw, z - hh],
      [x + hw, z + hh],
      [x - hw, z + hh],
    ]
    const points = cone.geometry.getAttribute('position') as THREE.BufferAttribute
    corners.forEach(([cx, cz], i) => {
      const [nx, nz] = corners[(i + 1) % 4]
      points.setXYZ(i * 2, cx, 0.3, cz)
      points.setXYZ(i * 2 + 1, nx, 0.3, nz)
      points.setXYZ(8 + i * 2, x, alt - 1.5, z)
      points.setXYZ(9 + i * 2, cx, 0.3, cz)
    })
    points.needsUpdate = true
  })

  const pick = (id: string) => {
    store.selection = { type: 'part', id }
    onSelect?.()
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (hero || e.delta > 5) return
    let node: THREE.Object3D | null = e.object
    while (node) {
      const id = node.name.replace(/^(motor|prop)_\d$/, 'motor_1')
      if (droneParts[id]) {
        e.stopPropagation()
        pick(id)
        return
      }
      node = node.parent
    }
  }

  return (
    <>
      <group ref={group} scale={DRONE_SCALE} onClick={click} {...(hero ? {} : cursor('pointer'))}>
        <primitive object={model} />
        {callouts &&
          !hero &&
          Object.entries(ANCHORS).map(([id, at]) => (
            <Html key={id} position={at} center zIndexRange={[5, 0]}>
              <button type="button" className="tag" onClick={(e) => { e.stopPropagation(); pick(id) }}>
                {droneParts[id].label}
              </button>
            </Html>
          ))}
      </group>
      <primitive object={cone} />
    </>
  )
}

/** advances the simulation and drives the camera */
function Director({ store, reducedMotion, hero }: WorldProps) {
  const view = useSceneControls()
  const { controls } = view
  const { camera, size } = useThree()
  const look = useRef(new THREE.Vector3())
  const goal = useRef(new THREE.Vector3())
  const aim = useRef(new THREE.Vector3())
  const [explore, setExplore] = useState(false)
  const angle = useRef(0.7)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (store.explore !== explore) setExplore(store.explore)
    if (!store.explore) {
      const next = hero ? chapters[0].drone : droneAt(store.progress)
      const k = reducedMotion ? 1 : 1 - Math.exp(-3 * dt)
      store.drone.x += (next.x - store.drone.x) * k
      store.drone.z += (next.z - store.drone.z) * k
      store.drone.alt += (next.alt - store.drone.alt) * k
    }
    if (store.speed > 0) {
      const steps = Math.ceil(store.speed)
      for (let i = 0; i < steps; i++) store.traffic.step((dt * store.speed) / steps, store.drone)
    }

    if (store.explore) {
      const c = controls.current
      if (!c) return
      const id = store.selection?.type === 'vehicle' ? store.selection.id : null
      const followed = store.follow ? store.traffic.vehicles.find((v) => v.id === id) : undefined
      if (followed) {
        const move = goal.current.set(followed.x, 0, followed.z).sub(c.target).multiplyScalar(0.1)
        c.target.add(move)
        camera.position.add(move)
      }
      c.update()
      look.current.copy(c.target)
      return
    }

    if (hero) {
      if (!reducedMotion) angle.current += dt * 0.07
      goal.current.set(Math.sin(angle.current) * 80, 54, Math.cos(angle.current) * 80)
      aim.current.set(0, 4, 0)
    } else {
      // the visitor is holding their own view of this checkpoint
      if (view.holding(store.progress)) {
        look.current.copy(controls.current!.target)
        return
      }
      const p = pose(chapters, store.progress)
      const fit = Math.max(1, 1.45 / (size.width / size.height))
      aim.current.set(p.target[0], p.target[1], p.target[2])
      goal.current.set(p.camera[0], p.camera[1], p.camera[2]).sub(aim.current).multiplyScalar(fit).add(aim.current)
    }
    const k = reducedMotion ? 1 : 1 - Math.exp(-4 * dt)
    camera.position.lerp(goal.current, k)
    look.current.lerp(aim.current, k)
    camera.lookAt(look.current)
    view.follow(look.current)
  })

  useViewShift(!!hero || explore)

  return (
    <SceneControls
      disabled={hero}
      explore={explore}
      controls={controls}
      look={look.current}
      onGrab={() => view.grab(store.progress)}
      minDistance={12}
      maxDistance={190}
    />
  )
}

export default function World(props: WorldProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ fov: 32, position: [40, 44, 62], near: 1, far: 600 }}
      onPointerMissed={() => {
        if (props.hero) return
        props.store.selection = null
        props.onSelect?.()
      }}
    >
      <Director {...props} />
      <Lighting />
      <Suspense fallback={null}>
        <City />
        <Signals store={props.store} />
        <Vehicles {...props} />
        <DroneRig {...props} />
      </Suspense>
    </Canvas>
  )
}

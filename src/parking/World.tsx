import { Html, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { cursor, Lighting, pose, SceneControls, setSceneCursor, shadows, useSceneControls, useViewShift } from '../story/shared'
import { chapters, espParts } from './chapters'
import { CLEAR, HOPS, IN_X, SENSOR_X, SLOTS, THRESHOLD, WAIT_X, WAIT_Z, carPose, distanceFor } from './sim'
import type { Store } from './state'

const CYAN = '#38d6ff'
const AMBER = '#ffb020'
const RED = '#ff5148'
const GREEN = '#35c873'
const ESP_NODES = ['pcb', 'pins', 'module', 'antenna', 'usb', 'regulator']

export interface WorldProps {
  store: Store
  reducedMotion: boolean
  active?: boolean
  onSelect?: () => void
}

/** a flat canvas texture that is redrawn only when its content changes */
function useCanvas(width: number, height: number) {
  const surface = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    let current = ''
    return {
      texture,
      draw(key: string, paint: (ctx: CanvasRenderingContext2D) => void) {
        if (key === current) return
        current = key
        const ctx = canvas.getContext('2d')!
        ctx.clearRect(0, 0, width, height)
        paint(ctx)
        texture.needsUpdate = true
      },
    }
  }, [width, height])
  useEffect(() => () => surface.texture.dispose(), [surface])
  return surface
}

function chip(ctx: CanvasRenderingContext2D, text: string, colour: string) {
  ctx.font = '600 34px ui-monospace, Consolas, monospace'
  const width = Math.min(ctx.canvas.width, ctx.measureText(text).width + 24)
  ctx.fillStyle = colour
  ctx.fillRect((ctx.canvas.width - width) / 2, 8, width, 48)
  ctx.fillStyle = '#06121f'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, ctx.canvas.width / 2, 34)
}

/** screen-sized label that always faces the camera */
function Label({ position, read }: { position: [number, number, number]; read: () => [string, string] | null }) {
  const surface = useCanvas(512, 64)
  const sprite = useRef<THREE.Sprite>(null)
  useFrame(({ size }) => {
    const s = sprite.current
    if (!s) return
    const value = read()
    s.visible = !!value
    if (!value) return
    const shrink = THREE.MathUtils.clamp(size.width / size.height, 0.55, 1)
    s.scale.set(0.16 * shrink, 0.02 * shrink, 1)
    surface.draw(value.join(), (ctx) => chip(ctx, value[0], value[1]))
  })
  return (
    <sprite ref={sprite} position={position} renderOrder={10}>
      <spriteMaterial map={surface.texture} depthTest={false} sizeAttenuation={false} toneMapped={false} />
    </sprite>
  )
}

/** lettering lying on the paper, like the hand-written slot names */
function PaperText({ text, position }: { text: string; position: [number, number, number] }) {
  const surface = useCanvas(256, 128)
  surface.draw(text, (ctx) => {
    ctx.font = '600 76px "Segoe Print", "Comic Sans MS", cursive'
    ctx.fillStyle = '#7a4c52'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 128, 66)
  })
  return (
    <mesh position={position} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[7, 3.5]} />
      <meshBasicMaterial map={surface.texture} transparent depthWrite={false} />
    </mesh>
  )
}

function Slot({
  index,
  store,
  models,
  onSelect,
  drag,
  readouts,
}: WorldProps & { index: number; models: Record<string, THREE.Object3D>; drag: (on: boolean) => void; readouts: () => boolean }) {
  const config = SLOTS[index]
  const { side, z } = config
  const row = Math.sign(z)
  const car = useRef<THREE.Group>(null)
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const mark = useRef<THREE.Mesh>(null)
  const held = useRef<{ moved: boolean; start: number; offset: number } | null>(null)
  const hit = useRef(new THREE.Vector3())
  const floor = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5), [])
  // the line a car follows from its place in the lane to its slot
  const path = useMemo(() => {
    const a = new THREE.Vector2(side * WAIT_X, row * WAIT_Z)
    const b = new THREE.Vector2(side * IN_X, z)
    return { a, d: b.clone().sub(a) }
  }, [side, row, z])

  const { sensor, body } = useMemo(() => {
    const sensor = shadows(models.sensor.clone(true))
    const body = models[config.car].clone(true)
    body.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const material = mesh.material as THREE.MeshStandardMaterial
      if (material.name === 'paint') {
        const tinted = material.clone()
        tinted.color.set(config.colour)
        mesh.material = tinted
      }
    })
    shadows(body)
    return { sensor, body }
  }, [models, config])

  useFrame((state) => {
    const slot = store.parking.slots[index]
    const pose = carPose(index, slot.u)
    car.current?.position.set(pose.x, 0, pose.z)
    car.current?.rotation.set(0, pose.heading, 0)
    if (mark.current) mark.current.visible = readouts()

    // ultrasonic wavefronts leave the sensor; they reach the car only when it is in the slot
    const gap = Math.min(distanceFor(slot.u), 22)
    const empty = distanceFor(slot.u) >= CLEAR
    rings.current.forEach((ring, k) => {
      if (!ring) return
      ring.visible = !slot.unplugged && store.parking.wifi && store.speed > 0
      const t = (state.clock.elapsedTime * 1.6 + k / 3) % 1
      const out = t < 0.5 ? t * 2 : (1 - t) * 2
      ring.position.set(side * (SENSOR_X - out * gap), 2.3, z)
      ring.scale.setScalar(0.5 + out * 0.9)
      const material = ring.material as THREE.MeshBasicMaterial
      material.color.set(slot.occupied ? AMBER : CYAN)
      material.opacity = (t < 0.5 ? 0.85 : 0.35) * (empty ? 0.45 : 1)
    })
  })

  /** how far along its path the pointer is, from 0 (lane) to 1 (slot) */
  const along = (e: ThreeEvent<PointerEvent>) => {
    if (!e.ray.intersectPlane(floor, hit.current)) return null
    const p = new THREE.Vector2(hit.current.x, hit.current.z).sub(path.a)
    return THREE.MathUtils.clamp(p.dot(path.d) / path.d.lengthSq(), 0, 1)
  }
  const down = (e: ThreeEvent<PointerEvent>) => {
    const u = along(e)
    if (u === null) return
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    held.current = { moved: false, start: e.clientX + e.clientY, offset: store.parking.slots[index].u - u }
    drag(true)
  }
  const move = (e: ThreeEvent<PointerEvent>) => {
    const grip = held.current
    const u = along(e)
    if (!grip || u === null) return
    if (Math.abs(e.clientX + e.clientY - grip.start) < 5 && !grip.moved) return
    grip.moved = true
    const slot = store.parking.slots[index]
    slot.dragging = true
    slot.goal = THREE.MathUtils.clamp(u + grip.offset, 0, 1)
  }
  const up = (e: ThreeEvent<PointerEvent>) => {
    const grip = held.current
    if (!grip) return
    e.stopPropagation()
    held.current = null
    const slot = store.parking.slots[index]
    slot.dragging = false
    // a click sends the car the other way; a drag leaves it where it was dropped, then it settles
    store.parking.park(index, grip.moved ? slot.goal > 0.5 : slot.goal < 0.5)
    drag(false)
    onSelect?.()
  }

  return (
    <>
      <group position={[side * SENSOR_X, 0, z]} rotation-y={side > 0 ? Math.PI : 0}>
        <primitive object={sensor} />
      </group>
      <group ref={car} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} {...cursor('grab')}>
        <primitive object={body} />
      </group>
      {[0, 1, 2].map((k) => (
        <mesh key={k} ref={(m) => void (rings.current[k] = m)} rotation-y={Math.PI / 2}>
          <torusGeometry args={[1.5, 0.08, 6, 24, Math.PI]} />
          <meshBasicMaterial transparent toneMapped={false} />
        </mesh>
      ))}
      {/* the 10 cm line */}
      <mesh ref={mark} position={[side * (SENSOR_X - THRESHOLD), 0.05, z]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.22, 9]} />
        <meshBasicMaterial color={RED} transparent opacity={0.75} />
      </mesh>
      <PaperText text={config.id} position={[side * 10.8, 0.06, z]} />
      <Label
        position={[side * (SENSOR_X + 1), 7, z]}
        read={() => {
          if (!readouts()) return null
          const slot = store.parking.slots[index]
          if (slot.unplugged) return [`${config.id}: unplugged`, RED]
          if (slot.reading >= CLEAR) return [`${config.id}: no car`, CYAN]
          return [`${config.id} ${slot.reading.toFixed(1)} cm`, slot.occupied ? AMBER : CYAN]
        }}
      />
    </>
  )
}

/** four neat runs along the paper's edge to the board */
function Wires() {
  const tubes = useMemo(
    () =>
      SLOTS.map(({ side, z }, i) => {
        const run = SENSOR_X + 3.4 + (i % 2) * 0.8
        const curve = new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(side * (SENSOR_X + 1.8), 0.5, z),
            new THREE.Vector3(side * run, 0.2, z),
            new THREE.Vector3(side * run, 0.2, 24),
            new THREE.Vector3(side * (13 + (i % 2) * 1.4), 0.4, 27 + (z < 0 ? -2.4 : 2.4)),
            new THREE.Vector3(side * (6 - (i % 2) * 1.6), 1.4, 27 + (z < 0 ? -2.8 : 2.8)),
          ],
          false,
          'catmullrom',
          0.3,
        )
        return new THREE.TubeGeometry(curve, 60, 0.15, 6)
      }),
    [],
  )
  return (
    <>
      {tubes.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow>
          <meshStandardMaterial color={['#d9483f', '#e8b23a', '#3f8fd6', '#46a86a'][i]} roughness={0.5} />
        </mesh>
      ))}
    </>
  )
}

/** antenna → IoT Core → Lambda → database → dashboard */
const ROUTE = [
  [6, 4, 27],
  [-24, 11, -36],
  [-8, 11, -39],
  [8, 11, -39],
  [25, 13, -35],
].map((p) => new THREE.Vector3(...(p as [number, number, number])))

const CURVES = HOPS.map((_, i) => {
  const a = ROUTE[i]
  const b = ROUTE[i + 1]
  const lift = a.clone().lerp(b, 0.5)
  lift.y += i === 0 ? 22 : 8
  return new THREE.QuadraticBezierCurve3(a, lift, b)
})

function Cloud({ store }: { store: Store }) {
  const dots = useRef<(THREE.Group | null)[]>([])
  const screen = useCanvas(620, 400)
  const paths = useMemo(
    () =>
      CURVES.map((curve) => {
        const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40))
        const material = new THREE.LineDashedMaterial({ color: CYAN, dashSize: 1, gapSize: 0.8, transparent: true, opacity: 0.55 })
        const line = new THREE.Line(geometry, material)
        line.computeLineDistances()
        return line
      }),
    [],
  )

  useFrame(() => {
    dots.current.forEach((dot, i) => {
      if (!dot) return
      const message = store.parking.messages[i]
      dot.visible = !!message
      if (message) CURVES[message.hop].getPoint(message.t, dot.position)
    })

    const slots = store.parking.slots
    screen.draw(slots.map((s) => +s.shown).join(''), (ctx) => {
      ctx.fillStyle = '#f7f8fa'
      ctx.fillRect(0, 0, 620, 400)
      ctx.fillStyle = '#141a22'
      ctx.font = '700 34px system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText('Parking Lot Status', 30, 52)
      ctx.font = '22px system-ui, sans-serif'
      ctx.fillStyle = '#5b6472'
      const taken = slots.filter((s) => s.shown).length
      ctx.fillText(`Available: ${4 - taken}    Occupied: ${taken}`, 30, 90)
      SLOTS.forEach((config, i) => {
        const x = config.side < 0 ? 110 : 350
        const y = config.z < 0 ? 120 : 255
        const colour = slots[i].shown ? RED : GREEN
        ctx.strokeStyle = colour
        ctx.lineWidth = 5
        ctx.strokeRect(x, y, 160, 110)
        ctx.fillStyle = colour
        ctx.font = '700 40px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(config.id, x + 80, y + 56)
        ctx.font = '22px system-ui, sans-serif'
        ctx.fillText(slots[i].shown ? 'Occupied' : 'Available', x + 80, y + 90)
      })
    })
  })

  const names = ['AWS IoT Core', 'Lambda', 'Database']
  return (
    <>
      {paths.map((line, i) => (
        <primitive key={i} object={line} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} ref={(g) => void (dots.current[i] = g)} visible={false}>
          <mesh>
            <sphereGeometry args={[0.9, 16, 16]} />
            <meshBasicMaterial color={AMBER} toneMapped={false} />
          </mesh>
          <Label
            position={[0, 2.4, 0]}
            read={() => {
              const m = store.parking.messages[i]
              return m ? [`${m.slot} ${m.occupied ? 'occupied' : 'free'}`, AMBER] : null
            }}
          />
        </group>
      ))}
      {names.map((name, i) => (
        <Label key={name} position={[ROUTE[i + 1].x, 15.5, ROUTE[i + 1].z]} read={() => [name, '#dce9f7']} />
      ))}
      <mesh position={[25, 10.6, -35.5]}>
        <planeGeometry args={[12.4, 8]} />
        <meshBasicMaterial map={screen.texture} toneMapped={false} />
      </mesh>
    </>
  )
}

function Table({ store, reducedMotion, onSelect, drag }: WorldProps & { drag: (on: boolean) => void }) {
  // distances are shown while sensing is the subject, and whenever the visitor has control
  const readouts = () => store.explore || ["sensing", "change"].includes(pose(chapters, store.progress).nearest.id)
  const { scene } = useGLTF('/models/parking.glb', false, false)
  const spread = useRef(0)
  const [open, setOpen] = useState(false)

  const { fixed, models, parts } = useMemo(() => {
    const fixed = scene.clone(true)
    const models: Record<string, THREE.Object3D> = {}
    for (const name of ['sensor', 'car_a', 'car_b']) {
      const node = fixed.getObjectByName(name)!
      node.removeFromParent()
      node.position.set(0, 0, 0)
      models[name] = node
    }
    shadows(fixed)
    const parts = ESP_NODES.map((name) => {
      const node = fixed.getObjectByName(name)!
      const offset = (node.userData.explode ?? [0, 0, 0]) as [number, number, number]
      return { name, node, base: node.position.clone(), offset: new THREE.Vector3(...offset) }
    })
    return { fixed, models, parts }
  }, [scene])

  useFrame((_, delta) => {
    const target = store.explore ? 0 : pose(chapters, store.progress).explode
    spread.current = reducedMotion ? target : THREE.MathUtils.damp(spread.current, target, 4, delta)
    for (const p of parts) p.node.position.copy(p.base).addScaledVector(p.offset, spread.current)
    const next = spread.current > 0.8
    if (next !== open) setOpen(next)
  })

  const pick = (id: string) => {
    store.part = id
    onSelect?.()
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    let node: THREE.Object3D | null = e.object
    while (node) {
      if (espParts[node.name]) {
        e.stopPropagation()
        pick(node.name)
        return
      }
      node = node.parent
    }
  }

  return (
    <>
      <primitive
        object={fixed}
        onClick={click}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          // the ESP32's parts are clickable; leave the cars' grab cursor alone
          let node: THREE.Object3D | null = e.object
          while (node && !espParts[node.name]) node = node.parent
          if (node) setSceneCursor('pointer')
          else if (document.documentElement.style.getPropertyValue('--scene-cursor') === 'pointer') setSceneCursor('')
        }}
        onPointerOut={() => {
          if (document.documentElement.style.getPropertyValue('--scene-cursor') === 'pointer') setSceneCursor('')
        }}
      />
      {SLOTS.map((slot, i) => (
        <Slot key={slot.id} index={i} store={store} reducedMotion={reducedMotion} models={models} onSelect={onSelect} drag={drag} readouts={readouts} />
      ))}
      {open &&
        Object.entries(espParts).map(([id, part]) => (
          <Html key={id} position={part.anchor} center zIndexRange={[5, 0]}>
            <button type="button" className="tag" onClick={(e) => { e.stopPropagation(); pick(id) }}>
              {part.label}
            </button>
          </Html>
        ))}
    </>
  )
}

/** advances the simulation, drives the camera and owns the orbit controls */
function Director({ store, reducedMotion, view, explore }: WorldProps & { view: ReturnType<typeof useSceneControls>; explore: boolean }) {
  const { controls } = view
  const { camera, size } = useThree()
  const look = useRef(new THREE.Vector3())
  const goal = useRef(new THREE.Vector3())
  const aim = useRef(new THREE.Vector3())
  useViewShift(explore)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (store.speed > 0) store.parking.update(dt * store.speed)
    // let a dragged car follow the pointer even while paused
    else for (const slot of store.parking.slots) if (slot.dragging) slot.u = slot.goal

    if (store.explore) {
      controls.current?.update()
      if (controls.current) look.current.copy(controls.current.target)
      return
    }
    // the visitor is holding their own view of this checkpoint
    if (view.holding(store.progress)) {
      look.current.copy(controls.current!.target)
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
      explore={explore}
      controls={controls}
      look={look.current}
      onGrab={() => view.grab(store.progress)}
      minDistance={20}
      maxDistance={220}
    />
  )
}

function Scene(props: WorldProps) {
  const view = useSceneControls()
  const controls = view.controls
  const [explore, setExplore] = useState(false)
  useFrame(() => {
    if (props.store.explore !== explore) setExplore(props.store.explore)
  })
  // stop the camera orbiting while a car is being dragged
  const drag = (on: boolean) => {
    if (controls.current) controls.current.enabled = !on
  }
  return (
    <>
      <Director {...props} view={view} explore={explore} />
      <Lighting extent={55} />
      <Suspense fallback={null}>
        <Table {...props} drag={drag} />
        <Wires />
        <Cloud store={props.store} />
      </Suspense>
    </>
  )
}

export default function World(props: WorldProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ fov: 32, position: [38, 62, 74], near: 1, far: 700 }}
      onPointerMissed={() => {
        props.store.part = null
        props.onSelect?.()
      }}
    >
      <Scene {...props} />
    </Canvas>
  )
}

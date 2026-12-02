import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type Vec3 = [number, number, number]

export interface StoryChapter {
  id: string
  title: string
  /** one or two short sentences, one idea */
  text: string
  /** label on the step rail */
  short?: string
  /** points at something visible in the scene */
  look?: string
  /** what the visitor can try at this step */
  hint?: string
  /** steps with the same group are shown together on the rail */
  group?: string
  planned?: boolean
  camera: Vec3
  target: Vec3
  explode: number
}

/** blend the two chapters either side of the scroll position */
export function pose<T extends StoryChapter>(chapters: T[], progress: number) {
  const i = Math.min(Math.floor(progress), chapters.length - 1)
  const a = chapters[i]
  const b = chapters[Math.min(i + 1, chapters.length - 1)]
  const t = THREE.MathUtils.smoothstep(progress - i, 0, 1)
  const mix = (p: number, q: number) => THREE.MathUtils.lerp(p, q, t)
  return {
    a,
    b,
    mix,
    nearest: chapters[Math.round(progress)] ?? a,
    camera: a.camera.map((v, k) => mix(v, b.camera[k])) as Vec3,
    target: a.target.map((v, k) => mix(v, b.target[k])) as Vec3,
    explode: mix(a.explode, b.explode),
  }
}

/** image-based fill light plus one shadow-casting sun */
export function Lighting({ extent = 62 }: { extent?: number }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.35
    return () => {
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return (
    <>
      <hemisphereLight args={['#dcebff', '#6b5a45', 0.9]} />
      <directionalLight
        position={[35, 60, 28]}
        color="#ffe6c4"
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent * 0.8}
        shadow-camera-bottom={-extent * 0.8}
        shadow-camera-far={180}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  )
}

/** leave room for the explanation panel: right of it on wide screens, above it on narrow ones */
export function useViewShift(centred: boolean) {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const { width: w, height: h } = size
    if (centred) cam.clearViewOffset()
    else if (w >= 900) cam.setViewOffset(w, h, -w * 0.13, 0, w, h)
    else cam.setViewOffset(w, h, 0, h * 0.16, w, h)
  }, [camera, size, centred])
}

/** a mouse can drag the scene at any step; on touch screens one finger has to keep scrolling the page */
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * Orbit (drag) and pan (right-drag) around the current checkpoint. While the visitor holds the
 * view, the story camera waits; once they scroll on, it takes the camera back along its path.
 * The wheel stays with the page until "Explore freely", which adds zoom.
 */
export function useSceneControls() {
  const controls = useRef<OrbitImpl>(null)
  /** the story position at which the visitor took the camera, or null */
  const held = useRef<number | null>(null)
  return {
    controls,
    /** true while the visitor's own view should be kept */
    holding(progress: number) {
      if (held.current !== null && Math.abs(progress - held.current) < 0.02 && controls.current) {
        controls.current.update()
        return true
      }
      held.current = null
      return false
    },
    /** keep the orbit centred on where the story camera looks, so a drag starts from there */
    follow(look: THREE.Vector3) {
      controls.current?.target.copy(look)
    },
    grab(progress: number) {
      held.current = progress
    },
  }
}

export function SceneControls({
  explore,
  controls,
  look,
  onGrab,
  minDistance,
  maxDistance,
  disabled,
}: {
  explore: boolean
  controls: RefObject<OrbitImpl | null>
  look: THREE.Vector3
  onGrab: () => void
  minDistance: number
  maxDistance: number
  disabled?: boolean
}) {
  const [fine] = useState(finePointer)
  if (disabled || (!explore && !fine)) return null
  return (
    <OrbitControls
      ref={controls}
      target={look.toArray()}
      maxPolarAngle={1.45}
      minDistance={minDistance}
      maxDistance={maxDistance}
      enableDamping
      enableZoom={explore}
      onStart={onGrab}
    />
  )
}

/** cursor for things in the scene that can be clicked or dragged; the scene itself shows a grab hand */
export function setSceneCursor(kind: '' | 'pointer' | 'grab') {
  if (kind) document.documentElement.style.setProperty('--scene-cursor', kind)
  else document.documentElement.style.removeProperty('--scene-cursor')
}

export function cursor(kind: 'pointer' | 'grab', onHover?: (on: boolean) => void) {
  return {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      setSceneCursor(kind)
      onHover?.(true)
    },
    onPointerOut: () => {
      setSceneCursor('')
      onHover?.(false)
    },
  }
}

export function shadows(root: THREE.Object3D) {
  root.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
  return root
}

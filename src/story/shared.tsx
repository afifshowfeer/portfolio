import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type Vec3 = [number, number, number]

export interface StoryChapter {
  id: string
  title: string
  text: string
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

/** leave room for the text card: shift the subject right on wide screens, up on narrow ones */
export function useViewShift(centred: boolean) {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const { width: w, height: h } = size
    if (centred) cam.clearViewOffset()
    else if (w >= 900) cam.setViewOffset(w, h, -w * 0.15, 0, w, h)
    else cam.setViewOffset(w, h, 0, h * 0.18, w, h)
  }, [camera, size, centred])
}

export function shadows(root: THREE.Object3D) {
  root.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
  return root
}

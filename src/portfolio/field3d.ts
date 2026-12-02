import * as THREE from 'three'
import { depth } from './depthStage'

/**
 * The page background: a field of points forming a slowly moving terrain.
 * Scrolling flies the camera forward through it (parallax), the pointer lifts and ripples the surface,
 * and a few wireframe solids float at different depths. All motion runs in the vertex shader.
 */

const vertex = /* glsl */ `
  uniform float uTime;
  uniform vec3 uMouse;
  uniform float uPower;
  uniform float uPR;
  attribute float aRand;
  varying float vAlpha;
  varying float vHeat;
  void main() {
    vec3 p = position;
    float t = uTime * 0.28;
    float h = sin(p.x * 0.11 + t) * 0.9
            + cos(p.z * 0.14 - t * 0.7) * 0.8
            + sin((p.x - p.z) * 0.065 + t * 0.5) * 1.3;
    vec2 dv = p.xz - uMouse.xz;
    float d2 = dot(dv, dv);
    float d = sqrt(d2);
    float bump = exp(-d2 * 0.016) * uPower;
    float ripple = sin(d * 0.75 - uTime * 2.2) * exp(-d * 0.085) * uPower;
    p.y += h + bump * 2.8 + ripple * 0.5;
    vHeat = clamp(bump + max(ripple, 0.0) * 0.45, 0.0, 1.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    gl_PointSize = min((1.5 + aRand * 1.6 + vHeat * 3.0) * (36.0 / depth), 5.5) * uPR;
    vAlpha = smoothstep(105.0, 18.0, depth) * smoothstep(5.0, 15.0, depth) * (0.4 + aRand * 0.5);
  }
`

const fragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uHot;
  uniform float uDim;
  varying float vAlpha;
  varying float vHeat;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.1, r);
    gl_FragColor = vec4(mix(uBase, uHot, vHeat), soft * (vAlpha + vHeat * 0.4) * uDim);
  }
`

export interface Backdrop {
  dispose: () => void
}

export function createBackdrop(canvas: HTMLCanvasElement, { reduced, fine }: { reduced: boolean; fine: boolean }): Backdrop {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  const pr = Math.min(window.devicePixelRatio, 1.5)
  renderer.setPixelRatio(pr)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 220)

  // terrain of points
  const small = window.innerWidth < 700
  const step = small ? 1.6 : 1.15
  const xs = Math.round(170 / step)
  const zs = Math.round(215 / step)
  const pos = new Float32Array(xs * zs * 3)
  const rnd = new Float32Array(xs * zs)
  let k = 0
  for (let i = 0; i < xs; i++)
    for (let j = 0; j < zs; j++) {
      pos[k * 3] = -85 + i * step + (Math.random() - 0.5) * step * 0.3
      pos[k * 3 + 1] = 0
      pos[k * 3 + 2] = 40 - j * step + (Math.random() - 0.5) * step * 0.3
      rnd[k] = Math.random()
      k++
    }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1))
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector3(0, 0, -20) },
    uPower: { value: 0 },
    uPR: { value: pr },
    uDim: { value: 1 },
    uBase: { value: new THREE.Color('#9db3d4') },
    uHot: { value: new THREE.Color('#e3865e') },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  scene.add(new THREE.Points(geo, mat))

  // floating wireframe solids at different depths
  const solids: { mesh: THREE.LineSegments; spin: THREE.Vector3; base: THREE.Vector3 }[] = []
  // kept to the right of the camera path, so they drift past beside the text column, not over it
  const shapes: [THREE.BufferGeometry, number, number, number, string, number][] = [
    [new THREE.OctahedronGeometry(1.6, 0), 19, 11, -14, '#e3865e', 0.4],
    [new THREE.IcosahedronGeometry(2.4, 0), 27, 7, -42, '#c9d3e3', 0.22],
    [new THREE.BoxGeometry(2.4, 2.4, 2.4), 21, 12, -68, '#c9d3e3', 0.2],
    [new THREE.DodecahedronGeometry(2.2, 0), 26, 8, -96, '#e3865e', 0.32],
    [new THREE.OctahedronGeometry(2, 0), 22, 10, -124, '#c9d3e3', 0.24],
    [new THREE.IcosahedronGeometry(1.8, 0), 18, 9, -150, '#e3865e', 0.3],
  ]
  for (const [g, x, y, z, color, opacity] of shapes) {
    const mesh = new THREE.LineSegments(
      new THREE.EdgesGeometry(g),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    )
    g.dispose()
    mesh.position.set(x, y, z)
    scene.add(mesh)
    solids.push({ mesh, base: mesh.position.clone(), spin: new THREE.Vector3(Math.random() * 0.3 + 0.1, Math.random() * 0.4 + 0.15, 0) })
  }

  // input
  const ndc = new THREE.Vector2(0, -0.2)
  const sway = new THREE.Vector2()
  let hasPointer = false
  let scroll = 0
  const ray = new THREE.Raycaster()
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    hasPointer = true
    if (reduced) render(0)
  }
  const onLeave = () => (hasPointer = false)
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    scroll = max > 0 ? window.scrollY / max : 0
    if (reduced) render(0)
  }
  const resize = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    baseFov = w < 700 ? 68 : 55
    camera.fov = baseFov + warp * 9
    camera.updateProjectionMatrix()
    if (reduced) render(0)
  }

  let time = 0
  let power = 0
  let camZ = 26
  let warp = 0
  let lastY = window.scrollY
  let baseFov = 55
  function render(dt: number) {
    time += dt
    // camera flies forward with scroll, sways toward the pointer
    // the content flies inward with the page, so the camera travels the length of the terrain with it
    // while the page flies inward, the camera rides the same smoothed travel as the content layers,
    // so the terrain moves exactly when (and as fast as) the sections do, and holds while one is read
    const flying = depth.active
    const along = flying ? depth.travel / Math.max(1, depth.count - 1) : scroll
    const targetZ = 26 - along * 112
    camZ = flying ? targetZ : camZ + (targetZ - camZ) * (reduced ? 1 : Math.min(1, dt * 3.5))
    // flight speed widens the lens and brightens the field, a rush forward while moving
    if (!reduced && dt > 0) {
      const speed = flying
        ? depth.speed
        : Math.min(1, Math.abs(window.scrollY - lastY) / dt / (window.innerHeight * 2.2))
      warp += (speed - warp) * Math.min(1, dt * (speed > warp ? 6 : 2.5))
      const fov = baseFov + warp * 9
      if (Math.abs(fov - camera.fov) > 0.01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }
    lastY = window.scrollY
    sway.x += ((fine ? ndc.x : 0) * 2.6 - sway.x) * Math.min(1, dt * 2.5 || 1)
    sway.y += ((fine ? ndc.y : 0) * 1.2 - sway.y) * Math.min(1, dt * 2.5 || 1)
    camera.position.set(sway.x, 7.5 + Math.sin(along * Math.PI) * 2.5 + sway.y, camZ)
    camera.lookAt(sway.x * 0.4, 0, camZ - 32)

    // where the pointer meets the terrain; on touch screens a slow wandering point stands in
    if (fine && hasPointer) {
      ray.setFromCamera(ndc, camera)
      if (ray.ray.intersectPlane(ground, hit)) uniforms.uMouse.value.lerp(hit, reduced ? 1 : Math.min(1, dt * 8))
    } else if (!fine) {
      uniforms.uMouse.value.set(Math.sin(time * 0.25) * 14, 0, camZ - 24 + Math.cos(time * 0.18) * 8)
    }
    const want = fine ? (hasPointer ? 1 : 0) : 0.7
    power += (want - power) * (reduced ? 1 : Math.min(1, dt * 2))
    uniforms.uPower.value = power
    uniforms.uTime.value = time
    // full strength in the hero, quieter behind reading sections
    const away = flying ? Math.min(1, depth.travel) : Math.min(1, window.scrollY / window.innerHeight)
    uniforms.uDim.value = (1 - away * 0.45) * (1 + warp * 0.7)

    for (const s of solids) {
      s.mesh.rotation.x += s.spin.x * dt
      s.mesh.rotation.y += s.spin.y * dt
      s.mesh.position.y = s.base.y + Math.sin(time * 0.5 + s.base.z) * 0.6
    }
    renderer.render(scene, camera)
  }

  let frame = 0
  let last = performance.now()
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    render(dt)
    frame = requestAnimationFrame(loop)
  }
  const onVisibility = () => {
    cancelAnimationFrame(frame)
    if (!document.hidden && !reduced) {
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
  }

  resize()
  onScroll()
  window.addEventListener('resize', resize)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  if (reduced) render(0)
  else frame = requestAnimationFrame(loop)

  return {
    dispose() {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      geo.dispose()
      mat.dispose()
      for (const s of solids) {
        s.mesh.geometry.dispose()
        ;(s.mesh.material as THREE.Material).dispose()
      }
      renderer.dispose()
    },
  }
}

import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/**
 * Hosts a lazily loaded 3D scene: stops rendering off screen and falls back to
 * the Blender render without WebGL or when loading fails.
 */
export default function Stage({
  poster,
  alt,
  children,
}: {
  poster: string
  alt: string
  children: (active: boolean) => ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(true)
  const [webgl] = useState(hasWebGL)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  const image = <img src={poster} alt={alt} className="h-full w-full object-contain" />
  return (
    <div ref={ref} className="studio h-full w-full">
      {webgl ? (
        <Fallback fallback={image}>
          <Suspense fallback={image}>{children(active)}</Suspense>
        </Fallback>
      ) : (
        image
      )}
    </div>
  )
}

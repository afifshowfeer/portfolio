import { profile } from './content'
import { useTilt } from './hooks'

/** Hero portrait in a glass frame that tilts gently toward the pointer. */
export default function Portrait() {
  const tilt = useTilt<HTMLDivElement>(5)
  return (
    <div ref={tilt} className="portrait">
      <div className="portrait__frame glass">
        <img src={profile.photo} alt={`Portrait of ${profile.name}`} width={960} height={1200} />
      </div>
    </div>
  )
}

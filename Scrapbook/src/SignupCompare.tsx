import { ChevronsLeftRight } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { photos } from './photos'
import './signup-compare.css'

export function SignupCompare() {
  const [position, setPosition] = useState(50)
  const [bend, setBend] = useState(0)
  const settle = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(settle.current), [])

  function move(next: number) {
    const distance = Math.min(next, 100 - next)
    const limit = Math.min(5, distance)
    setBend(Math.max(-limit, Math.min(limit, (next - position) * 1.8)))
    setPosition(next)
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(() => setBend(0), 95)
  }

  function movePointer(event: PointerEvent<HTMLInputElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const percentage = 100 * (event.clientX - left) / width
    move(Math.round(Math.max(0, Math.min(100, percentage))))
  }

  return <figure className="signup-compare">
    <div className="signup-compare-frame" data-moving={bend !== 0} style={{ '--split': position + '%', '--bend': bend + '%' } as CSSProperties}>
      <div className="signup-compare-journal" aria-hidden="true">
        <span>My journal / California</span>
        <strong>The long<br/>way home.</strong>
        <img src={photos.waves} alt="" draggable={false}/>
        <small>Big Sur, California</small>
      </div>
      <div className="signup-compare-original" aria-hidden="true">
        <img src={photos.waves} alt="" draggable={false}/>
        <span>Original photo</span>
      </div>
      <div className="signup-compare-seam" aria-hidden="true"><i/></div>
      <span className="signup-compare-handle" aria-hidden="true"><ChevronsLeftRight size={20}/></span>
      <input className="signup-compare-range" type="range" min="0" max="100" value={position}
        aria-label="Compare the original coastal photo and the scrapbook page"
        aria-valuetext={position + '% original photo visible'}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
          event.currentTarget.setPointerCapture(event.pointerId)
          movePointer(event)
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) movePointer(event)
        }}
        onChange={event => move(event.currentTarget.valueAsNumber)}/>
    </div>
    <figcaption>Drag to compare the original photo and the scrapbook page.</figcaption>
  </figure>
}

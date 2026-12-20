import { useEffect, useRef, useState } from 'react'

type Dot = { homeX: number; homeY: number; x: number; y: number; vx: number; vy: number; color: string }

export function ImageParticles({ src, alt }: { src: string; alt: string }) {
  const surface = useRef<HTMLCanvasElement>(null)
  const interaction = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  const [interactive, setInteractive] = useState(false)

  useEffect(() => {
    const canvas = surface.current
    const button = interaction.current
    const context = canvas?.getContext('2d')
    const sample = document.createElement('canvas')
    const pixels = sample.getContext('2d', { willReadFrequently: true })
    if (!canvas || !button || !context || !pixels) return

    const image = new Image()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let dots: Dot[] = []
    let pointer: { x: number; y: number } | null = null
    let spacing = 7
    let width = 0
    let height = 0
    let frame = 0
    let loaded = false

    function render() {
      if (!context) return
      context.clearRect(0, 0, width, height)
      for (const dot of dots) {
        context.fillStyle = dot.color
        context.beginPath()
        context.arc(dot.x, dot.y, spacing * .54, 0, Math.PI * 2)
        context.fill()
      }
    }

    function tick() {
      frame = 0
      let moving = false
      for (const dot of dots) {
        let x = dot.homeX
        let y = dot.homeY
        if (pointer) {
          const dx = dot.homeX - pointer.x
          const dy = dot.homeY - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance > 0 && distance < 76) {
            const push = (1 - distance / 76) ** 2 * 56 / distance
            x += dx * push
            y += dy * push
          }
        }
        dot.vx = (dot.vx + (x - dot.x) * .1) * .74
        dot.vy = (dot.vy + (y - dot.y) * .1) * .74
        dot.x += dot.vx
        dot.y += dot.vy
        moving ||= Math.abs(dot.vx) + Math.abs(dot.vy) + Math.abs(x - dot.x) + Math.abs(y - dot.y) > .24
      }
      render()
      if (moving) frame = requestAnimationFrame(tick)
    }

    function wake() {
      if (!motion.matches && !frame && dots.length) frame = requestAnimationFrame(tick)
    }

    function localPoint(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    function scatter(x: number, y: number) {
      if (motion.matches) return
      for (const dot of dots) {
        const dx = dot.x - x
        const dy = dot.y - y
        const distance = Math.hypot(dx, dy)
        if (distance > 0 && distance < 155) {
          const impulse = (1 - distance / 155) * 24 / distance
          dot.vx += dx * impulse
          dot.vy += dy * impulse
        }
      }
      wake()
    }

    function resize() {
      if (!loaded || !canvas || !context || !pixels) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (!width || !height) return
      const dpr = Math.min(devicePixelRatio, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      spacing = Math.max(6, Math.sqrt(width * height / 3100))
      const cols = Math.ceil(width / spacing)
      const rows = Math.ceil(height / spacing)
      sample.width = cols
      sample.height = rows
      const scale = Math.max(cols / image.naturalWidth, rows / image.naturalHeight)
      const drawWidth = image.naturalWidth * scale
      const drawHeight = image.naturalHeight * scale
      pixels.drawImage(image, (cols - drawWidth) / 2, (rows - drawHeight) / 2, drawWidth, drawHeight)
      const { data } = pixels.getImageData(0, 0, cols, rows)
      dots = Array.from({ length: cols * rows }, (_, index) => {
        const x = (index % cols + .5) * spacing
        const y = (Math.floor(index / cols) + .5) * spacing
        const offset = index * 4
        const color = 'rgb(' + [data[offset], data[offset + 1], data[offset + 2]].map(value => Math.round(value / 12) * 12).join(',') + ')'
        return { x, y, homeX: x, homeY: y, vx: 0, vy: 0, color }
      })
      render()
      setReady(true)
      setInteractive(!motion.matches)
    }

    function move(event: PointerEvent) {
      if (motion.matches) return
      pointer = localPoint(event)
      wake()
    }
    function leave() { pointer = null; wake() }
    function press(event: PointerEvent) {
      const { x, y } = localPoint(event)
      scatter(x, y)
    }
    function activate(event: MouseEvent) {
      if (event.detail === 0) scatter(width / 2, height / 2)
    }
    function motionChanged() {
      setInteractive(loaded && !motion.matches)
      if (!motion.matches) return
      cancelAnimationFrame(frame)
      frame = 0
      pointer = null
      for (const dot of dots) {
        dot.x = dot.homeX
        dot.y = dot.homeY
        dot.vx = dot.vy = 0
      }
      render()
    }

    image.onload = () => { loaded = true; resize() }
    image.src = src
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    motion.addEventListener('change', motionChanged)
    button.addEventListener('pointermove', move)
    button.addEventListener('pointerleave', leave)
    button.addEventListener('pointercancel', leave)
    button.addEventListener('pointerdown', press)
    button.addEventListener('click', activate)
    return () => {
      image.onload = null
      observer.disconnect()
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', motionChanged)
      button.removeEventListener('pointermove', move)
      button.removeEventListener('pointerleave', leave)
      button.removeEventListener('pointercancel', leave)
      button.removeEventListener('pointerdown', press)
      button.removeEventListener('click', activate)
    }
  }, [src])

  return <button type="button" className="auth-particle-image" ref={interaction} disabled={!interactive}
    aria-label={alt + '. Scatter image particles.'} aria-describedby="auth-particle-caption" data-ready={ready}>
    <img src={src} alt=""/>
    <canvas ref={surface} className="auth-particle-canvas" aria-hidden="true"/>
  </button>
}

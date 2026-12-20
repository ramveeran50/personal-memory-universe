// Adapted from the Aceternity UI Draggable Card registry component.
// https://ui.aceternity.com/components/draggable-card
import { createContext, useContext, useRef, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { motion, useDragControls, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { Grip } from 'lucide-react'

const Boundary = createContext<{ ref: RefObject<HTMLDivElement | null>; enabled: boolean } | null>(null)
const springConfig = { stiffness: 100, damping: 20, mass: 0.5 }

export function DraggableCardBody({ className = '', children }: { className?: string; children: ReactNode }) {
  const boundary = useContext(Boundary)
  const reducedMotion = useReducedMotion()
  const enabled = Boolean(boundary?.enabled && !reducedMotion)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const dragControls = useDragControls()

  const rotateX = useSpring(useTransform(mouseY, [-150, 150], [12, -12]), springConfig)
  const rotateY = useSpring(useTransform(mouseX, [-150, 150], [-12, 12]), springConfig)
  const glareOpacity = useSpring(useTransform(mouseX, [-150, 0, 150], [0.14, 0, 0.14]), springConfig)

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!enabled || event.pointerType !== 'mouse') return
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    mouseX.set(event.clientX - (rect.left + rect.width / 2))
    mouseY.set(event.clientY - (rect.top + rect.height / 2))
  }
  function resetTilt() {
    mouseX.set(0)
    mouseY.set(0)
  }

  return <motion.div
    ref={cardRef}
    className={'draggable-card-body ' + className}
    drag={enabled}
    dragControls={dragControls}
    dragListener={false}
    dragConstraints={boundary?.ref}
    dragElastic={0.22}
    dragSnapToOrigin
    dragTransition={{ bounceStiffness: 360, bounceDamping: 22 }}
    style={enabled ? { rotateX, rotateY } : undefined}
    whileDrag={enabled ? { scale: 1.045, zIndex: 10 } : undefined}
    onPointerMove={handlePointerMove}
    onPointerLeave={resetTilt}
    onDragEnd={resetTilt}
  >
    {children}
    {enabled && <span className="photo-drag-handle" aria-hidden="true" onPointerDown={event => dragControls.start(event)}><Grip size={17}/></span>}
    {enabled && <motion.div aria-hidden="true" style={{ opacity: glareOpacity }} className="draggable-card-glare"/>}
  </motion.div>
}

export function DraggableCardContainer({ className = '', enabled = true, children }: { className?: string; enabled?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  return <Boundary.Provider value={{ ref, enabled }}>
    <div ref={ref} className={'draggable-card-container ' + className}>{children}</div>
  </Boundary.Provider>
}

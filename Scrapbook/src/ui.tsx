import { ArrowUpRight, Aperture, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

export function Brand({ onClick }: { onClick: () => void }) {
  return <button className="brand" onClick={onClick}><Aperture size={25} strokeWidth={2.4} /> scrapbook<span>.</span></button>
}
export function Arrow({ size = 17 }: { size?: number }) { return <ArrowUpRight size={size} aria-hidden="true" /> }
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '20px' }} transition={{ duration: .5 }}>{children}</motion.div>
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close() }, [])
  return <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="dialog-content"><div className="split"><h2 id="dialog-title">{title}</h2><button className="icon" onClick={onClose} aria-label="Close dialog"><X /></button></div>{children}</div>
  </dialog>
}


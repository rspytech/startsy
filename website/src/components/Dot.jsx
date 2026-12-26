// Dot in one pose, blinking now and then, and what he says. Used by the levels game (/search), sign-up and the waiting place.
import { useEffect, useRef } from 'react'
import { DOT, drawDot } from '../lib/dot'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Dot({ pose, size = 3 }) {
  const ref = useRef(null)
  useEffect(() => {
    const g = ref.current.getContext('2d')
    drawDot(g, pose)
    if (pose.eyes === 'shut' || still()) return
    let off
    const blink = setInterval(() => { drawDot(g, { ...pose, blink: true }); off = setTimeout(() => drawDot(g, pose), 130) }, 3200)
    return () => { clearInterval(blink); clearTimeout(off) }
  }, [pose])
  return <canvas ref={ref} width={DOT.W} height={DOT.H} aria-hidden="true" style={{ width: DOT.W * size, height: DOT.H * size, imageRendering: 'pixelated' }} className="shrink-0" />
}

export function Says({ pose, line }) {
  return (
    <div className="flex items-end gap-2">
      <Dot pose={pose} size={2.5} />
      {line && <p key={line} className="rise mb-3 rounded-xl rounded-bl-sm border border-line-strong bg-raised px-3 py-2 text-sm text-soft">{line}</p>}
    </div>
  )
}

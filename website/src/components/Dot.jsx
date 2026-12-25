// Dot in one pose, blinking now and then, and what he says. Used by the levels game (/search) and startsy world, where
// he is the player and may wear something (`look`).
import { useEffect, useRef } from 'react'
import { DOT } from '../lib/dot'
import { drawYou } from '../lib/world'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Dot({ pose, size = 3, look = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    drawYou(ref.current, look, pose)
    if (pose.eyes === 'shut' || still()) return
    let off
    const blink = setInterval(() => { drawYou(ref.current, look, { ...pose, blink: true }); off = setTimeout(() => ref.current && drawYou(ref.current, look, pose), 130) }, 3200)
    return () => { clearInterval(blink); clearTimeout(off) }
  }, [pose, look])
  return <canvas ref={ref} width={DOT.W} height={DOT.H} aria-hidden="true" style={{ width: DOT.W * size, height: DOT.H * size, imageRendering: 'pixelated' }} className="shrink-0" />
}

export function Says({ pose, line, look }) {
  return (
    <div className="flex items-end gap-2">
      <Dot pose={pose} size={2.5} look={look} />
      {line && <p key={line} className="rise mb-3 rounded-xl rounded-bl-sm border border-line-strong bg-raised px-3 py-2 text-sm text-soft">{line}</p>}
    </div>
  )
}

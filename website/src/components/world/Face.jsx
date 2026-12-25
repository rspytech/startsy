// One person's pixel face: always the same for the same person, in the colour of what they are to you.
import { useEffect, useRef } from 'react'
import { drawFace } from '../../lib/world-art'

export default function Face({ who, state = 'met', mood = '', size = 36 }) {
  const ref = useRef(null)
  const { id, gender, age } = who
  useEffect(() => { drawFace(ref.current, { id, gender, age, kind: state, mood }) }, [id, gender, age, state, mood])
  return <canvas ref={ref} width={18} height={18} aria-hidden="true" style={{ width: size, height: size, imageRendering: 'pixelated' }} className="shrink-0" />
}

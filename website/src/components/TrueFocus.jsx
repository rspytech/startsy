// The animated "Starting made easy." heading from the old startsy.in: one word at a time comes into focus while
// the others blur, and a frame with four green corners glides to it. Same timings as the old site.
// People who turn off motion on their device get the sentence sharp and still.
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

export default function TrueFocus({ sentence, blurAmount = 5, borderColor = '#ccc', animationDuration = 0.5, pauseBetweenAnimations = 1, className = '' }) {
  const words = sentence.split(' ')
  const still = useReducedMotion()
  const [current, setCurrent] = useState(0)
  const [rect, setRect] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const box = useRef(null)
  const wordRefs = useRef([])

  useEffect(() => {
    if (still) return
    const id = setInterval(() => setCurrent((i) => (i + 1) % words.length), (animationDuration + pauseBetweenAnimations) * 1000)
    return () => clearInterval(id)
  }, [still, animationDuration, pauseBetweenAnimations, words.length])

  useEffect(() => {
    const measure = () => {
      const word = wordRefs.current[current]
      if (!word || !box.current) return
      const p = box.current.getBoundingClientRect()
      const w = word.getBoundingClientRect()
      setRect({ x: w.left - p.left, y: w.top - p.top, width: w.width, height: w.height })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [current])

  const corner = 'absolute h-4 w-4 rounded-[3px] border-[3px]'
  const glow = { borderColor, filter: `drop-shadow(0 0 4px ${borderColor})` }

  return (
    // Screen readers and search engines read the plain sentence (with its spaces); the animated words are hidden from them.
    <span ref={box} className={`relative flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      <span className="sr-only">{sentence}</span>
      {words.map((word, i) => (
        <span
          key={i}
          ref={(el) => (wordRefs.current[i] = el)}
          aria-hidden="true"
          className="relative"
          style={{ filter: still || i === current ? 'blur(0px)' : `blur(${blurAmount}px)`, transition: `filter ${animationDuration}s ease` }}
        >
          {word}
        </span>
      ))}
      {!still && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0"
          animate={{ x: rect.x, y: rect.y, width: rect.width, height: rect.height }}
          transition={{ duration: animationDuration }}
        >
          <span className={`${corner} -left-2.5 -top-2.5 border-b-0 border-r-0`} style={glow} />
          <span className={`${corner} -right-2.5 -top-2.5 border-b-0 border-l-0`} style={glow} />
          <span className={`${corner} -bottom-2.5 -left-2.5 border-r-0 border-t-0`} style={glow} />
          <span className={`${corner} -bottom-2.5 -right-2.5 border-l-0 border-t-0`} style={glow} />
        </motion.span>
      )}
    </span>
  )
}

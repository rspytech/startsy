// Crop a photo before it is posted, like Instagram: pick a shape (Original, Square, Portrait 4:5, Wide 1.91:1),
// drag to move, pinch / scroll / slider to zoom. Returns a JPEG (at most 1600 px wide) made in the browser, so big
// phone photos also get smaller before upload.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const SHAPES = [['Original', 0], ['Square', 1], ['Portrait', 4 / 5], ['Wide', 1.91]]
const MAX_OUT = 1600

// Frame size that fits the box (bw × bh) with the given width/height ratio.
const fitFrame = (ratio, bw, bh) => (bw / bh > ratio ? { w: Math.round(bh * ratio), h: bh } : { w: bw, h: Math.round(bw / ratio) })
// Keep the image covering the frame: offset x is between (frame - image) and 0.
const clampOffset = (v, frame, size) => Math.min(0, Math.max(frame - size, v))

export default function ImageCropper({ file, step, total, onDone, onCancel }) {
  const [img, setImg] = useState(null)
  const [shape, setShape] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [box, setBox] = useState({ w: 320, h: 320 })
  const [busy, setBusy] = useState(false)
  const area = useRef(null)
  const pointers = useRef(new Map())
  const pinch = useRef(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const i = new Image()
    i.onload = () => setImg(i)
    i.onerror = () => onCancel('This photo could not be opened. Try a JPG or PNG.')
    i.src = url
    return () => { i.onload = i.onerror = null; URL.revokeObjectURL(url) } // a stopped load must not report an error
  }, [file, onCancel])

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width && height) setBox({ w: Math.floor(width), h: Math.floor(height) }) })
    ro.observe(area.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCancel()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onCancel])

  const ratio = img ? SHAPES[shape][1] || img.naturalWidth / img.naturalHeight : 1
  const frame = fitFrame(ratio, box.w, box.h)
  const scale = img ? Math.max(frame.w / img.naturalWidth, frame.h / img.naturalHeight) * zoom : 1
  const iw = img ? img.naturalWidth * scale : 0
  const ih = img ? img.naturalHeight * scale : 0
  const place = (x, y) => ({ x: clampOffset(x, frame.w, iw), y: clampOffset(y, frame.h, ih) })
  const at = place(pos.x, pos.y)

  // Re-centre when the shape changes or the photo first loads.
  useEffect(() => { setZoom(1); setPos({ x: -1e6, y: -1e6 }) }, [shape, img])
  useEffect(() => { if (pos.x === -1e6 && img) setPos({ x: (frame.w - iw) / 2, y: (frame.h - ih) / 2 }) }, [pos, img, frame.w, frame.h, iw, ih])

  const zoomTo = (z) => {
    const nz = Math.min(4, Math.max(1, z))
    const k = nz / zoom // zoom around the frame's centre
    setPos({ x: frame.w / 2 - (frame.w / 2 - at.x) * k, y: frame.h / 2 - (frame.h / 2 - at.y) * k })
    setZoom(nz)
  }

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom }
    }
  }
  const move = (e) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()]
      zoomTo(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d))
    } else if (pointers.current.size === 1) {
      setPos(place(at.x + e.clientX - prev.x, at.y + e.clientY - prev.y))
    }
  }
  const up = (e) => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = null }
  const key = (e) => {
    const d = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]
    if (d) { e.preventDefault(); setPos(place(at.x + d[0], at.y + d[1])) }
    if (e.key === '+' || e.key === '=') zoomTo(zoom + 0.1)
    if (e.key === '-') zoomTo(zoom - 0.1)
  }

  const done = () => {
    setBusy(true)
    const sw = frame.w / scale
    const sh = frame.h / scale
    const outW = Math.round(Math.min(MAX_OUT, sw))
    const outH = Math.round(outW * (frame.h / frame.w))
    const c = document.createElement('canvas')
    c.width = outW
    c.height = outH
    const g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, -at.x / scale, -at.y / scale, sw, sh, 0, 0, outW, outH)
    c.toBlob((blob) => {
      setBusy(false)
      if (blob) onDone(new File([blob], (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.9)
  }

  // Drawn over the whole page (the app's top bar and bottom menu included), and the page behind it doesn't scroll.
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="crop-title" className="fixed inset-0 z-[100] flex flex-col bg-night">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <button type="button" className="btn btn-quiet" onClick={() => onCancel()}>Cancel</button>
        <h2 id="crop-title" className="font-display text-lg">Crop{total > 1 ? ` ${step} of ${total}` : ''}</h2>
        <button type="button" className="btn btn-go" onClick={done} disabled={!img || busy}>{busy ? 'Saving…' : step < total ? 'Next' : 'Done'}</button>
      </header>
      <div className="flex min-h-0 flex-1 p-4"><div ref={area} className="relative flex min-h-0 flex-1 items-center justify-center">
        {img && (
          <div tabIndex={0} aria-label="Photo. Drag or use the arrow keys to move it, plus and minus to zoom." onKeyDown={key}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onWheel={(e) => zoomTo(zoom - e.deltaY * 0.002)}
            style={{ width: frame.w, height: frame.h }} className="relative cursor-grab touch-none select-none overflow-hidden rounded-sm active:cursor-grabbing">
            <img src={img.src} alt="" draggable={false} style={{ width: iw, height: ih, transform: `translate(${at.x}px, ${at.y}px)` }} className="pointer-events-none absolute left-0 top-0 max-w-none" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 border border-white/50 [background:linear-gradient(to_right,transparent_33.2%,rgb(255_255_255/0.3)_33.3%,transparent_33.4%,transparent_66.6%,rgb(255_255_255/0.3)_66.7%,transparent_66.8%),linear-gradient(to_bottom,transparent_33.2%,rgb(255_255_255/0.3)_33.3%,transparent_33.4%,transparent_66.6%,rgb(255_255_255/0.3)_66.7%,transparent_66.8%)]" />
          </div>
        )}
      </div></div>
      <div className="border-t border-line px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <label className="mx-auto flex max-w-md items-center gap-3 text-sm text-muted">
          Zoom
          <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => zoomTo(Number(e.target.value))} className="flex-1 accent-[#00de62]" />
        </label>
        <div role="radiogroup" aria-label="Shape" className="mx-auto mt-3 flex max-w-md justify-center gap-2">
          {SHAPES.map(([label], i) => (
            <button key={label} type="button" role="radio" aria-checked={shape === i} aria-pressed={shape === i} className="chip" onClick={() => setShape(i)}>{label}</button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}

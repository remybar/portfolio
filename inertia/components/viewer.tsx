import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react'
import { image, title, type Item } from '~/lib/gallery'

type Point = { x: number; y: number }
export function Viewer({
  item,
  owner,
  close,
  index,
  total,
  go,
}: {
  item: Item
  owner: boolean
  close: () => void
  index: number
  total: number
  go: (n: number) => void
}) {
  const [scale, zoom] = useState(1)
  const [pos, move] = useState({ x: 0, y: 0 })
  const [visible, show] = useState(true)
  const points = useRef(new Map<number, Point>())
  const start = useRef(0)
  const last = useRef(0)
  const timer = useRef(0)
  function resize(n: number) {
    zoom(Math.max(1, Math.min(n, 8)))
    if (n <= 1) move({ x: 0, y: 0 })
  }
  function controls() {
    show(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => show(false), 3000)
  }
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  })
  useEffect(() => {
    timer.current = window.setTimeout(() => show(false), 3000)
    return () => window.clearTimeout(timer.current)
  }, [])
  const distance = () => {
    const [a, b] = points.current.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  return (
    <div
      className="viewer"
      onPointerMove={controls}
      onPointerDown={controls}
      onWheel={(e) => resize(scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2))}
    >
      <div
        className="surface"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          points.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          start.current = points.current.size === 1 ? e.clientX : Number.NaN
        }}
        onPointerMove={(e) => {
          const current = points.current
          const old = current.get(e.pointerId)
          if (!old) return
          const before = current.size === 2 ? distance() : 0
          current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (before) resize((scale * distance()) / before)
          else if (scale > 1) move({ x: pos.x + e.clientX - old.x, y: pos.y + e.clientY - old.y })
        }}
        onPointerCancel={() => points.current.clear()}
        onPointerUp={(e) => {
          points.current.delete(e.pointerId)
          const delta = e.clientX - start.current
          if (scale === 1 && Math.abs(delta) > 65) go(delta > 0 ? -1 : 1)
          else if (Math.abs(delta) < 12) {
            if (Date.now() - last.current < 350) resize(scale === 1 ? 2 : 1)
            last.current = Date.now()
          }
        }}
      >
        <img
          draggable={false}
          src={image(item, owner ? 3840 : 1920, owner)}
          alt={title(item)}
          style={{ transform: 'translate(' + pos.x + 'px,' + pos.y + 'px) scale(' + scale + ')' }}
        />
      </div>
      <div className="viewer-tools row" style={{ opacity: visible ? 1 : 0 }}>
        <button aria-label="Précédent" disabled={index <= 0} onClick={() => go(-1)}>
          <ChevronLeft />
        </button>
        {index + 1} / {total}
        <button aria-label="Suivant" disabled={index >= total - 1} onClick={() => go(1)}>
          <ChevronRight />
        </button>
        <button aria-label="Réduire" onClick={() => resize(scale / 1.5)}>
          <Minus />
        </button>
        <button aria-label="Agrandir" onClick={() => resize(scale * 1.5)}>
          <Plus />
        </button>
        <button aria-label="Quitter le plein écran" onClick={close}>
          <X />
        </button>
      </div>
    </div>
  )
}

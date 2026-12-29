import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import type { Foto } from '../tipos'
import { Deslizador } from './Deslizador'

export interface Recortavel { gerar(): Foto }
interface Aberta { img: HTMLImageElement; w: number; h: number; fundo: string }

/** Abre a foto e descobre a cor da borda, para completar o fundo quando ela não ocupa o quadro todo. */
export async function abrirFoto(arquivo: File): Promise<Aberta> {
  const img = new Image()
  img.src = URL.createObjectURL(arquivo)
  try { await img.decode() } catch { URL.revokeObjectURL(img.src); throw new Error('Não consegui abrir essa foto. Envie em JPG, PNG ou WebP.') }
  const c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), g = c.getContext('2d', { willReadFrequently: true })!
  g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); g.drawImage(img, 0, 0, 8, 8)
  const d = g.getImageData(0, 0, 8, 8).data, cantos = [0, 7, 56, 63].map((i) => i * 4)
  const cor = [0, 1, 2].map((k) => Math.round(cantos.reduce((s, i) => s + d[i + k], 0) / 4))
  return { img, w: img.naturalWidth, h: img.naturalHeight, fundo: `rgb(${cor})` }
}

const limitar = (v: number, m: number) => Math.max(-m, Math.min(m, v))

/** Enquadra a foto em 4:5: arraste para mover, controle (ou pinça, ou roda do mouse) para aproximar. */
export function Recorte({ foto, ref }: { foto: Aberta; ref: Ref<Recortavel> }) {
  const caixa = useRef<HTMLDivElement>(null), dedos = useRef(new Map<number, { x: number; y: number }>())
  const [lado, setLado] = useState(0)
  useLayoutEffect(() => { const o = new ResizeObserver(([e]) => setLado(e.contentRect.width)); o.observe(caixa.current!); return () => o.disconnect() }, [])
  useEffect(() => () => URL.revokeObjectURL(foto.img.src), [foto])
  // posição em fração da largura do quadro, para não depender do tamanho da tela
  const cobre = Math.max(1 / foto.w, 1.25 / foto.h), min = Math.min(1 / foto.w, 1.25 / foto.h) / cobre
  const [v, setV] = useState({ z: 1, x: 0, y: 0 })
  const ajusta = (z: number, x: number, y: number) => {
    const n = Math.max(min, Math.min(4, z)), e = cobre * n
    setV({ z: n, x: limitar(x, Math.abs(foto.w * e - 1) / 2), y: limitar(y, Math.abs(foto.h * e - 1.25) / 2) })
  }
  const zoom = (z: number) => { const k = Math.max(min, Math.min(4, z)) / v.z; ajusta(z, v.x * k, v.y * k) }

  useImperativeHandle(ref, () => ({
    gerar() {
      const e = cobre * v.z
      const desenhar = (w: number, q: number) => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: w * 1.25 }), g = c.getContext('2d')!
        g.fillStyle = foto.fundo; g.fillRect(0, 0, c.width, c.height)
        g.imageSmoothingQuality = 'high'
        g.drawImage(foto.img, ((1 - foto.w * e) / 2 + v.x) * w, ((1.25 - foto.h * e) / 2 + v.y) * w, foto.w * e * w, foto.h * e * w)
        const webp = c.toDataURL('image/webp', q)
        return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', q)
      }
      return { p: desenhar(400, 0.8), g: desenhar(960, 0.82) }
    },
  }))

  const mover = (e: React.PointerEvent) => {
    const m = dedos.current, a = m.get(e.pointerId)
    if (!a) return
    const b = { x: e.clientX, y: e.clientY }
    if (m.size === 2) {
      const o = [...m.entries()].find(([k]) => k !== e.pointerId)![1], d = (p: typeof a) => Math.hypot(p.x - o.x, p.y - o.y)
      zoom(v.z * (d(b) / Math.max(1, d(a))))
    } else ajusta(v.z, v.x + (b.x - a.x) / lado, v.y + (b.y - a.y) / lado)
    m.set(e.pointerId, b)
  }
  const solta = (e: React.PointerEvent) => dedos.current.delete(e.pointerId)
  const e = cobre * v.z * lado
  return (
    <div>
      <div ref={caixa} className="cartaz mx-auto w-full max-w-[min(300px,34dvh)] cursor-grab touch-none select-none active:cursor-grabbing" style={{ background: foto.fundo }} role="img" aria-label="Prévia do enquadramento da foto"
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }) }} onPointerMove={mover} onPointerUp={solta} onPointerCancel={solta} onWheel={(ev) => zoom(v.z * (ev.deltaY > 0 ? 0.94 : 1.06))}>
        <img src={foto.img.src} alt="" draggable={false} className="pointer-events-none absolute left-1/2 top-1/2 max-w-none" style={{ width: foto.w * e, height: foto.h * e, transform: `translate(calc(-50% + ${v.x * lado}px), calc(-50% + ${v.y * lado}px))` }} />
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33.2%,rgb(255_255_255/.45)_33.2%_33.5%,transparent_33.5%_66.5%,rgb(255_255_255/.45)_66.5%_66.8%,transparent_66.8%),linear-gradient(to_bottom,transparent_33.2%,rgb(255_255_255/.45)_33.2%_33.5%,transparent_33.5%_66.5%,rgb(255_255_255/.45)_66.5%_66.8%,transparent_66.8%)]" />
      </div>
      <p className="mb-6 mt-2 text-center text-[15px] text-suave">Arraste para posicionar.</p>
      <Deslizador rotulo="Aproximar" valor={v.z} min={min} max={4} mudar={zoom} texto={`${v.z.toFixed(1).replace('.', ',')}x`} />
    </div>
  )
}

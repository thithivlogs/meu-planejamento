import { useSpring, useTransform, useVelocity } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'

/** Controle deslizante com balão que tem peso: ele fica um pouco para trás e inclina com a velocidade. */
export function Deslizador({ rotulo, valor, min, max, mudar, texto }: { rotulo: string; valor: number; min: number; max: number; mudar: (v: number) => void; texto: string }) {
  const [vivo, setVivo] = useState(false), p = max > min ? (valor - min) / (max - min) : 0
  const x = useSpring(p * 100, { stiffness: 320, damping: 24 }), left = useTransform(x, (v) => `calc(${v}% + ${14 - v * 0.28}px)`)
  const rotate = useTransform(useVelocity(x), [-400, 400], [24, -24], { clamp: true })
  useEffect(() => x.set(p * 100), [p, x])
  return (
    <label className="block">
      <span className="rotulo !mb-1">{rotulo}</span>
      <span className="relative block">
        <m.span aria-hidden className="num pointer-events-none absolute bottom-full z-10 -ml-7 w-14 origin-bottom rounded-xl bg-tinta py-1 text-center text-sm font-bold text-fundo" style={{ left, rotate }} initial={false} animate={vivo ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }} transition={{ duration: 0.16 }}>{texto}</m.span>
        <input type="range" className="deslizador" min={min} max={max} step="any" value={valor} aria-valuetext={texto} onChange={(e) => mudar(+e.target.value)} onPointerDown={() => setVivo(true)} onPointerUp={() => setVivo(false)} onPointerCancel={() => setVivo(false)} onFocus={(e) => { if (e.target.matches(':focus-visible')) setVivo(true) }} onBlur={() => setVivo(false)} style={{ '--p': `${p * 100}%` } as React.CSSProperties} />
      </span>
    </label>
  )
}

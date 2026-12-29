import * as m from 'motion/react-m'
import { useReducedMotion } from 'motion/react'
import { SITE } from '../config/site'
import { suave } from '../lib/movimento'
import { ir, trocar } from '../lib/rota'

/** A caixa recebe o material, fecha as abas e ganha o check. */
function Caixa() {
  const calmo = useReducedMotion()
  const t = (delay: number, duration = 0.32) => (calmo ? { duration: 0 } : { delay, duration, ease: suave })
  const aba = (lado: 1 | -1) => (
    <m.path d={lado < 0 ? 'M40 92 L120 92 L120 60 L62 60 Z' : 'M200 92 L120 92 L120 60 L178 60 Z'} fill={lado < 0 ? '#e0b574' : '#d6a862'}
      style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }} initial={{ scaleY: -0.9, skewX: lado * 24 }} animate={{ scaleY: 1, skewX: 0 }} transition={t(0.42)} />
  )
  return (
    <svg viewBox="0 0 240 230" className="mx-auto w-52 md:w-60" aria-hidden>
      <ellipse cx="120" cy="212" rx="92" ry="9" fill="#000" opacity=".22" />
      <m.g initial={{ y: 0 }} animate={{ y: [0, 0, 7, 0] }} transition={calmo ? { duration: 0 } : { duration: 0.95, times: [0, 0.72, 0.84, 1] }}>
        <path d="M40 92 L62 60 H178 L200 92 Z" fill="#6f4c22" />
        <m.g initial={{ y: -70, opacity: 0 }} animate={{ y: 74, opacity: 1 }} transition={t(0.05, 0.36)}>
          <path d="M92 40 h56 l-7 58 h-42 z" fill="#f4f6f2" /><path d="M94.500 58 h51 l-2.400 20 h-46.200 z" fill="#7d9b6a" /><path d="M92 40 a28 22 0 0 1 56 0" fill="none" stroke="#c7ccc6" strokeWidth="4" />
        </m.g>
        {aba(-1)}{aba(1)}
        <path d="M40 92 H200 V196 a8 8 0 0 1 -8 8 H48 a8 8 0 0 1 -8 -8 Z" fill="#cf9f5a" />
        <path d="M40 92 H200 V104 H40 Z" fill="#000" opacity=".08" />
        <m.rect x="108" y="60" width="24" height="62" fill="#f4e6c8" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={t(0.72, 0.2)} />
      </m.g>
      <m.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={calmo ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 18, delay: 0.88 }}>
        <circle cx="120" cy="150" r="34" fill="#f2b632" />
        <m.path d="M104 151 l11 11 l22 -23" fill="none" stroke="#1b210f" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(1.0, 0.24)} />
      </m.g>
    </svg>
  )
}

export function Enviado({ numero }: { numero: string }) {
  const surge = (delay: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: suave, delay } })
  return (
    <main className="na-faixa grid min-h-dvh place-items-center bg-faixa px-5 py-10 text-center text-white">
      <div className="w-full max-w-md">
        <Caixa />
        <m.p {...surge(0.95)} className="mt-6 text-lg">Pedido enviado</m.p>
        <m.h1 {...surge(1.02)} className="num mt-1 text-[60px] md:text-[76px]">{numero}</m.h1>
        <m.p {...surge(1.1)} className="mx-auto mt-3 max-w-[34ch] text-white/85">O Trade já recebeu. Quando ficar pronto, retire no {SITE.retirada}.</m.p>
        <div className="mt-8 grid gap-2">
          <button type="button" className="btn btn-acao" onClick={() => ir('pedidos')}>Acompanhar pedido</button>
          <button type="button" className="btn border border-white/35 hover:bg-white/10" onClick={() => trocar('inicio')}>Voltar ao catálogo</button>
        </div>
      </div>
    </main>
  )
}

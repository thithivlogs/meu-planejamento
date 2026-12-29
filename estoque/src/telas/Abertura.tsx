import * as m from 'motion/react-m'
import { useState } from 'react'
import { poucoMovimento } from '../lib/movimento'

const jaViu = () => { try { const v = sessionStorage.getItem('estoque:abertura'); sessionStorage.setItem('estoque:abertura', '1'); return !!v } catch { return false } }
// contorno de uma caixa vista em perspectiva, no centro de uma tela de 100 x 100
const CAIXA = 'M50 41 L58 45.500 V54.500 L50 59 L42 54.500 V45.500 Z'

/** O contorno da caixa se desenha, enche de verde e vira a janela por onde o site aparece. Uma vez por sessão, sem segurar toques. */
export function Abertura() {
  const [ver, setVer] = useState(() => !poucoMovimento() && !jaViu())
  if (!ver) return null
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] grid place-items-center overflow-hidden">
      <m.svg viewBox="0 0 100 100" className="h-[100vmax] w-[100vmax] shrink-0 overflow-visible" initial={{ scale: 1 }} animate={{ scale: 16 }} transition={{ delay: 0.66, duration: 0.5, ease: [0.7, 0, 0.84, 0] }} onAnimationComplete={() => setVer(false)}>
        <path fillRule="evenodd" fill="#050b07" d={`M-60 -60 H160 V160 H-60 Z ${CAIXA}`} />
        <m.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.62, duration: 0.2 }}>
          <path d={CAIXA} fill="#050b07" />
          <m.path d={CAIXA} fill="#1f7a36" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.36, duration: 0.22 }} />
          <m.path d={`${CAIXA} M42 45.500 L50 50 L58 45.500 M50 50 V59`} fill="none" stroke="#f4f7f1" strokeWidth=".45" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.48, ease: 'easeInOut' }} />
        </m.g>
      </m.svg>
    </div>
  )
}

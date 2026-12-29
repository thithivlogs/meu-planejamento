import * as m from 'motion/react-m'
import { useState } from 'react'
import { SITE } from '../config/site'
import { poucoMovimento } from '../lib/movimento'

const jaViu = () => { try { const v = sessionStorage.getItem('estoque:abertura'); sessionStorage.setItem('estoque:abertura', '1'); return !!v } catch { return false } }

/** Entrada curta, só na primeira visita da sessão. Não segura nenhum toque. */
export function Abertura() {
  const [ver, setVer] = useState(() => !poucoMovimento() && !jaViu())
  if (!ver) return null
  return (
    <m.div aria-hidden className="pointer-events-none fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-[#17401d] text-white" initial={{ y: 0 }} animate={{ y: '-101%' }} transition={{ delay: 0.62, duration: 0.42, ease: [0.7, 0, 0.2, 1] }} onAnimationComplete={() => setVer(false)}>
      <p className="flex flex-wrap justify-center gap-x-[.28em] overflow-hidden px-6 text-center text-[clamp(44px,11vw,120px)] font-bold leading-[1.1] tracking-tight [font-stretch:125%]">
        {SITE.nome.split(' ').map((p, i) => <m.span key={i} className="inline-block" initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.04 + i * 0.08, duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>{p}</m.span>)}
      </p>
    </m.div>
  )
}

import { Check } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import type { ReactNode } from 'react'
import { micro, suave } from '../lib/movimento'

/** O próprio botão vira a barra de progresso e termina em um check. */
export function BotaoProgresso({ estado, children, indo, pronto, className = '', ...resto }: { estado: 'livre' | 'indo' | 'pronto'; children: ReactNode; indo: string; pronto: string; className?: string } & Pick<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick' | 'disabled'>) {
  return (
    <button {...resto} disabled={resto.disabled || estado !== 'livre'} aria-busy={estado === 'indo'} className={`btn relative overflow-hidden ${estado === 'livre' ? 'btn-acao' : 'bg-alta text-tinta'} ${className}`}>
      {estado !== 'livre' && <m.span aria-hidden className="absolute inset-0 origin-left bg-verde" initial={{ scaleX: 0.04 }} animate={{ scaleX: estado === 'pronto' ? 1 : 0.88 }} transition={{ duration: estado === 'pronto' ? 0.22 : 2.4, ease: suave }} />}
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span key={estado} className={`relative flex items-center gap-2 ${estado === 'livre' ? '' : 'text-white [text-shadow:0_1px_2px_rgb(0_0_0/.6)]'}`} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={micro}>
          {estado === 'livre' ? children : estado === 'indo' ? indo : <><Check size={20} strokeWidth={3} />{pronto}</>}
        </m.span>
      </AnimatePresence>
    </button>
  )
}

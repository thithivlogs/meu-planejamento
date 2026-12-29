import { AnimatePresence, usePresenceData } from 'motion/react'
import * as m from 'motion/react-m'
import { useRef } from 'react'
import { micro } from '../lib/movimento'

function Valor({ n }: { n: number }) {
  const sentido = usePresenceData() as number
  return (
    <m.span
      className="inline-block"
      initial={{ y: `${sentido * 70}%`, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: `${sentido * -70}%`, opacity: 0 }}
      transition={micro}
    >
      {n.toLocaleString('pt-BR')}
    </m.span>
  )
}

/** Número que rola para cima ao aumentar e para baixo ao diminuir. */
export function Numero({ n, className = '' }: { n: number; className?: string }) {
  const antes = useRef(n), sentido = useRef(1)
  if (antes.current !== n) { sentido.current = n > antes.current ? 1 : -1; antes.current = n }
  return (
    <span className={`num relative inline-flex justify-center overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false} custom={sentido.current}>
        <Valor key={n} n={n} />
      </AnimatePresence>
    </span>
  )
}

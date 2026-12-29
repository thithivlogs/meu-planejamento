import { useDragControls, useIsPresent, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { mola } from '../lib/movimento'
import { voltar } from '../lib/rota'
import { X } from 'lucide-react'

export function useLargo(px = 768) {
  const q = `(min-width: ${px}px)`
  const [v, setV] = useState(() => matchMedia(q).matches)
  useEffect(() => { const l = matchMedia(q), f = () => setV(l.matches); l.addEventListener('change', f); return () => l.removeEventListener('change', f) }, [q])
  return v
}

/** Escurece o fundo. Ao sair, para de capturar toques na hora. */
export function Veu({ fechar }: { fechar: () => void }) {
  return <m.div aria-hidden className="absolute inset-0 bg-[#030805]/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} onClick={fechar} />
}

/** Painel que sobe de baixo no celular e entra pela lateral no computador. Arraste pelo topo para fechar. */
export function Painel({ titulo, extra, children, rodape, fechar = voltar }: { titulo: string; fechar?: () => void; extra?: ReactNode; children: ReactNode; rodape?: ReactNode }) {
  const largo = useLargo(), presente = useIsPresent(), calmo = useReducedMotion()
  const arrasto = useDragControls(), ref = useRef<HTMLDivElement>(null)
  const eixo = largo ? 'x' : 'y'
  const fora = calmo ? { opacity: 0 } : { [eixo]: '104%' }
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])

  return (
    <div className="fixed inset-0 z-50" style={{ pointerEvents: presente ? 'auto' : 'none' }}>
      <Veu fechar={() => fechar()} />
      <m.div
        ref={ref} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[28px] bg-superficie outline-none md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[460px] md:rounded-l-[28px] md:rounded-tr-none"
        style={{ boxShadow: 'var(--sombra-alta)' }}
        initial={fora} animate={{ x: 0, y: 0, opacity: 1 }} exit={fora} transition={mola}
        drag={eixo} dragControls={arrasto} dragListener={false}
        dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }} dragElastic={{ top: 0, left: 0, right: 1, bottom: 1 }}
        onDragEnd={(_, i) => { if (i.offset[eixo] > 110 || i.velocity[eixo] > 500) fechar() }}
      >
        <div className="shrink-0 touch-none select-none px-4 pb-2 pt-2 md:px-6 md:pt-5" onPointerDown={(e) => { if (!(e.target as Element).closest('button')) arrasto.start(e) }}>
          <div aria-hidden className="mx-auto mb-2 h-1.5 w-11 rounded-full bg-[var(--contorno)] md:hidden" />
          <div className="flex items-center gap-2">
            <h2 className="mr-auto text-[26px]">{titulo}</h2>
            {extra}
            <button type="button" className="btn-icone -mr-2" aria-label="Fechar" onClick={() => fechar()}><X size={22} /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 md:px-6">{children}</div>
        {rodape && <div className="shrink-0 border-t border-linha bg-superficie px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] md:rounded-bl-[28px] md:px-6">{rodape}</div>}
      </m.div>
    </div>
  )
}

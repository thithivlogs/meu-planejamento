import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect } from 'react'
import { useLoja } from '../lib/loja'
import { micro } from '../lib/movimento'

export function Aviso() {
  const aviso = useLoja((e) => e.aviso), fechar = useLoja((e) => e.fecharAviso)
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => fechar(aviso.id), aviso.acao ? 6000 : 3200)
    return () => clearTimeout(t)
  }, [aviso, fechar])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-[80] flex justify-center">
      <AnimatePresence mode="popLayout">
        {aviso && (
          <m.div key={aviso.id} className={`${aviso.acao ? 'pointer-events-auto' : ''} flex min-h-12 max-w-md items-center gap-2 rounded-xl bg-tinta py-1 pl-4 pr-2 text-[15px] font-medium text-fundo`} style={{ boxShadow: 'var(--sombra-alta)' }}
            initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={micro}>
            <span className="py-2 pr-2">{aviso.texto}</span>
            {aviso.acao && <button type="button" className="min-h-11 shrink-0 rounded-lg px-3 font-bold underline underline-offset-4" onClick={() => { aviso.acao!.fazer(); fechar() }}>{aviso.acao.rotulo}</button>}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

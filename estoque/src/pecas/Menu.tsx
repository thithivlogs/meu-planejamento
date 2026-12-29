import { Ellipsis } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { elastica } from '../lib/movimento'

/** Menu que nasce do próprio botão. Fecha com Esc, toque fora ou escolha. */
export function Menu({ rotulo, opcoes }: { rotulo: string; opcoes: { texto: string; icone: ReactNode; fazer: () => void }[] }) {
  const [aberto, abrir] = useState(false), caixa = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!aberto) return
    caixa.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const fora = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) abrir(false) }
    addEventListener('pointerdown', fora)
    return () => removeEventListener('pointerdown', fora)
  }, [aberto])
  const teclas = (e: React.KeyboardEvent) => {
    if (!aberto) return
    const l = [...caixa.current!.querySelectorAll<HTMLElement>('[role=menuitem]')], i = l.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') { e.stopPropagation(); abrir(false); botao.current?.focus() }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus() }
    else if (e.key === 'Tab') abrir(false)
  }
  return (
    <div ref={caixa} className={`relative ${aberto ? 'z-20' : ''}`} onKeyDown={teclas}>
      <button ref={botao} type="button" className="btn-icone" aria-label={rotulo} aria-haspopup="menu" aria-expanded={aberto} onClick={() => abrir(!aberto)}><Ellipsis size={22} /></button>
      <AnimatePresence>
        {aberto && (
          <m.div role="menu" aria-label={rotulo} className="absolute right-0 top-0 w-60 origin-top-right rounded-[22px] border border-linha bg-alta p-1.5" style={{ boxShadow: 'var(--sombra-alta)' }}
            initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.12 } }} transition={elastica}>
            {opcoes.map((o) => <button key={o.texto} type="button" role="menuitem" tabIndex={-1} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-left font-semibold hover:bg-superficie" onClick={() => { abrir(false); botao.current?.focus(); o.fazer() }}>{o.icone}{o.texto}</button>)}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

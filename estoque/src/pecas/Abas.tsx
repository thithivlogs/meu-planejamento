import * as m from 'motion/react-m'
import { useEffect, useId, useRef } from 'react'
import { elastica } from '../lib/movimento'

/** Aba deslizante: a pílula escorrega até a opção escolhida. */
export function Abas({ opcoes, valor, mudar, rotulo, className = '' }: { opcoes: [valor: string, texto: string][]; valor: string; mudar: (v: string) => void; rotulo: string; className?: string }) {
  const id = useId(), ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const c = ref.current, b = c?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (c && b) c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' })
  }, [valor])
  return (
    <m.div ref={ref} layoutScroll role="group" aria-label={rotulo} className={`rolagem relative flex ${className}`}>
      {opcoes.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={v === valor} onClick={() => mudar(v)} className={`relative min-h-11 flex-none rounded-full px-4 text-[15px] font-semibold transition-colors duration-200 ${v === valor ? 'text-white' : 'text-suave hover:text-tinta'}`}>
          {v === valor && <m.span layoutId={id} aria-hidden className="absolute inset-0 bg-verde" style={{ borderRadius: 99 }} transition={elastica} />}
          <span className="relative">{t}</span>
        </button>
      ))}
    </m.div>
  )
}

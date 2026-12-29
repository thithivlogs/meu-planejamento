import { Minus, Plus } from 'lucide-react'
import { useAnimate } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import { poucoMovimento } from '../lib/movimento'
import { encaixar, maximo, motivoDoLimite } from '../lib/regras'
import type { Material } from '../tipos'
import { Numero } from './Numero'

interface Props { m: Material; valor: number; mudar: (n: number) => void; minimo?: number; teto?: number }

/** − número +. O número também aceita digitação. No limite, treme e explica. */
export function Quantidade({ m, valor, mudar, minimo = m.multiplo, teto = maximo(m) }: Props) {
  const [ref, animar] = useAnimate<HTMLDivElement>()
  const [aviso, setAviso] = useState('')
  const [digitando, setDigitando] = useState<string | null>(null)
  const id = useId()

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 3500)
    return () => clearTimeout(t)
  }, [aviso])

  const limite = () => {
    setAviso(teto < maximo(m) ? `${motivoDoLimite(m)} O resto já está no carrinho.` : motivoDoLimite(m))
    if (!poucoMovimento()) animar(ref.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.25 })
  }
  const tentar = (n: number) => {
    if (n > teto) { limite(); mudar(teto) } else { setAviso(''); mudar(Math.max(minimo, n)) }
  }
  const concluir = () => {
    if (digitando === null) return
    const n = parseInt(digitando, 10)
    setDigitando(null)
    if (Number.isFinite(n)) tentar(n > teto ? n : encaixar(m, n))
  }

  return (
    <div>
      <div ref={ref} className="inline-flex h-12 items-center rounded-xl border border-linha bg-superficie">
        <button type="button" className="btn-icone" aria-label={`Diminuir ${m.nome}`} disabled={valor <= minimo} style={{ opacity: valor <= minimo ? 0.35 : 1 }} onClick={() => tentar(valor - m.multiplo)}>
          <Minus size={20} />
        </button>
        <span className="relative grid h-11 w-14 place-items-center text-[17px] font-bold">
          {digitando === null && <span aria-hidden className="pointer-events-none"><Numero n={valor} /></span>}
          <input
            className="num absolute inset-0 w-full rounded-lg bg-transparent text-center text-[17px]"
            style={{ color: digitando === null ? 'transparent' : undefined, caretColor: 'var(--tinta)' }}
            inputMode="numeric" aria-label={`Quantidade de ${m.nome}`} aria-describedby={id}
            value={digitando ?? String(valor)}
            onFocus={(e) => { setDigitando(String(valor)); const alvo = e.target; requestAnimationFrame(() => alvo.select()) }}
            onChange={(e) => setDigitando(e.target.value.replace(/\D/g, '').slice(0, 5))}
            onBlur={concluir}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </span>
        <button type="button" className="btn-icone" aria-label={`Aumentar ${m.nome}`} style={{ opacity: valor >= teto ? 0.35 : 1 }} onClick={() => tentar(valor + m.multiplo)}>
          <Plus size={20} />
        </button>
      </div>
      <p id={id} role="status" className={aviso ? 'mt-1.5 text-sm font-medium text-erro' : 'so-leitor'}>{aviso}</p>
    </div>
  )
}

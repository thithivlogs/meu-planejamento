import { Minus, Plus } from 'lucide-react'
import { useAnimate } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useLoja } from '../lib/loja'
import { poucoMovimento } from '../lib/movimento'
import { encaixar, maximo, motivoDoLimite } from '../lib/regras'
import type { Material } from '../tipos'
import { Numero } from './Numero'

interface Props { m: Material; valor: number; mudar: (n: number) => void; minimo?: number; teto?: number; noCard?: boolean }

/** − número +. Segurar o botão acelera. O número também aceita digitação. No limite, treme e explica. */
export function Quantidade({ m, valor, mudar, minimo = m.multiplo, teto = maximo(m), noCard }: Props) {
  const [ref, animar] = useAnimate<HTMLDivElement>()
  const [aviso, setAviso] = useState('')
  const [digitando, setDigitando] = useState<string | null>(null)
  const id = useId()

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 3500)
    return () => clearTimeout(t)
  }, [aviso])

  const avisar = useLoja((e) => e.avisar)
  const limite = () => {
    if (noCard) avisar(motivoDoLimite(m))
    else setAviso(teto < maximo(m) ? `${motivoDoLimite(m)} O resto já está no carrinho.` : motivoDoLimite(m))
    if (!poucoMovimento()) animar(ref.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.25 })
  }
  const tentar = (n: number) => {
    if (n > teto) { limite(); mudar(teto) } else { setAviso(''); mudar(Math.max(minimo, n)) }
  }
  // segurar o − ou o + repete, e depois de um tempo anda de 10 em 10
  const agora = useRef(valor), vez = useRef(0), repetiu = useRef(false)
  useEffect(() => { agora.current = valor }, [valor])
  const soltar = () => clearTimeout(vez.current)
  useEffect(() => soltar, [])
  const segurar = (sinal: 1 | -1) => (e: React.PointerEvent) => {
    if (e.button) return
    repetiu.current = false; soltar()
    let n = 0
    const passo = () => {
      const v = agora.current + sinal * m.multiplo * (++n > 12 ? 10 : 1), piso = Math.max(minimo, m.multiplo)
      repetiu.current = true
      if (sinal > 0 && agora.current >= teto) return limite()
      if (sinal < 0 && agora.current <= piso) return
      agora.current = sinal > 0 ? Math.min(teto, v) : Math.max(piso, v)
      mudar(agora.current); vez.current = window.setTimeout(passo, 90)
    }
    vez.current = window.setTimeout(passo, 420)
  }
  const botao = (sinal: 1 | -1) => ({
    type: 'button' as const, className: `grid shrink-0 select-none place-items-center rounded-full [-webkit-touch-callout:none] ${noCard ? 'h-11 w-11' : 'h-12 w-12'}`,
    onPointerDown: segurar(sinal), onPointerUp: soltar, onPointerLeave: soltar, onPointerCancel: soltar, onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => { if (repetiu.current) repetiu.current = false; else tentar(valor + sinal * m.multiplo) },
  })
  const concluir = () => {
    if (digitando === null) return
    const n = parseInt(digitando, 10)
    setDigitando(null)
    if (Number.isFinite(n)) tentar(n > teto ? n : encaixar(m, n))
  }

  return (
    <div>
      <div ref={ref} className={`inline-flex items-center rounded-full ${noCard ? 'h-11 bg-[#1f7a36] text-white shadow-lg shadow-black/30' : 'h-[52px] bg-alta px-0.5'}`}>
        <button {...botao(-1)} aria-label={`Diminuir ${m.nome}`} disabled={valor <= minimo} style={{ opacity: valor <= minimo ? 0.35 : 1 }}><Minus size={20} /></button>
        <span className={`relative grid h-11 ${noCard ? 'w-11' : 'w-14'} place-items-center text-[17px] font-bold`}>
          {digitando === null && <span aria-hidden className="pointer-events-none"><Numero n={valor} /></span>}
          <input
            className="num absolute inset-0 w-full rounded-lg bg-transparent text-center text-[17px]"
            style={{ color: digitando === null ? 'transparent' : undefined, caretColor: 'currentColor' }}
            inputMode="numeric" aria-label={`Quantidade de ${m.nome}`} aria-describedby={id}
            value={digitando ?? String(valor)}
            onFocus={(e) => { setDigitando(String(valor)); const alvo = e.target; requestAnimationFrame(() => alvo.select()) }}
            onChange={(e) => setDigitando(e.target.value.replace(/\D/g, '').slice(0, 5))}
            onBlur={concluir}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </span>
        <button {...botao(1)} aria-label={`Aumentar ${m.nome}`} style={{ opacity: valor >= teto ? 0.35 : 1 }}><Plus size={20} /></button>
      </div>
      <p id={id} role="status" className={aviso ? 'mt-1.5 text-sm font-medium text-erro' : 'so-leitor'}>{aviso}</p>
    </div>
  )
}

import { ShoppingBasket } from 'lucide-react'
import { useAnimate } from 'motion/react'
import { useEffect, useRef } from 'react'
import { useLoja } from '../lib/loja'
import { poucoMovimento } from '../lib/movimento'
import { ir } from '../lib/rota'
import { Numero } from './Numero'

/** Quantos materiais e quantas unidades há no carrinho. */
export function useContador() {
  const itens = useLoja((e) => e.carrinho.itens)
  return { n: itens.length, un: itens.reduce((s, i) => s + i.quantidade, 0) }
}

/** Pulsa quando o total aumenta, no tempo em que a miniatura chega. */
export function usePulso(un: number) {
  const [ref, animar] = useAnimate<HTMLSpanElement>(), antes = useRef(un)
  useEffect(() => {
    if (un > antes.current && ref.current && !poucoMovimento()) animar(ref.current, { scale: [1, 1.4, 1] }, { duration: 0.28, delay: 0.42 })
    antes.current = un
  }, [un, animar, ref])
  return ref
}

export function BotaoCarrinho({ className = '' }: { className?: string }) {
  const { n, un } = useContador(), ref = usePulso(un)
  return (
    <button type="button" data-alvo-carrinho className={`btn-icone relative ${className}`} aria-label={`Carrinho, ${n} ${n === 1 ? 'material' : 'materiais'}`} onClick={() => ir('carrinho')}>
      <ShoppingBasket size={22} />
      <span ref={ref} aria-hidden className="absolute -right-0.5 -top-0.5 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-verde px-1.5 text-[13px] font-bold leading-none text-white" style={{ display: n ? undefined : 'none' }}><Numero n={n} /></span>
    </button>
  )
}

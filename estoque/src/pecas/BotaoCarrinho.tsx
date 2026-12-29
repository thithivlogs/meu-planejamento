import { ShoppingBasket } from 'lucide-react'
import { useAnimate } from 'motion/react'
import { useEffect, useRef } from 'react'
import { useLoja } from '../lib/loja'
import { poucoMovimento } from '../lib/movimento'
import { ir } from '../lib/rota'
import { Numero } from './Numero'

/** Contador do carrinho: mostra quantos materiais há e pulsa quando entra um. */
export function useContador() {
  const itens = useLoja((e) => e.carrinho.itens)
  return { n: itens.length, un: itens.reduce((s, i) => s + i.quantidade, 0) }
}

export function BotaoCarrinho({ texto, className = '' }: { texto?: boolean; className?: string }) {
  const { n, un } = useContador()
  const [ref, animar] = useAnimate<HTMLSpanElement>()
  const antes = useRef(un)
  useEffect(() => {
    if (un > antes.current && ref.current && !poucoMovimento()) animar(ref.current, { scale: [1, 1.35, 1] }, { duration: 0.25, delay: 0.42 })
    antes.current = un
  }, [un, animar, ref])
  return (
    <button type="button" data-alvo-carrinho className={`relative ${texto ? 'btn' : 'btn-icone'} ${className}`} aria-label={`Carrinho, ${n} ${n === 1 ? 'material' : 'materiais'}`} onClick={() => ir('carrinho')}>
      <ShoppingBasket size={22} />
      {texto && 'Carrinho'}
      <span ref={ref} aria-hidden className={`${texto ? '' : 'absolute -right-0.5 -top-0.5'} grid h-[22px] min-w-[22px] place-items-center rounded-full bg-acao px-1.5 text-[13px] font-bold leading-none text-sobre-acao`} style={{ display: n ? undefined : 'none' }}>
        <Numero n={n} />
      </span>
    </button>
  )
}

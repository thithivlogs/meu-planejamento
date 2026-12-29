import { Check, Plus } from 'lucide-react'
import { AnimatePresence, useAnimate } from 'motion/react'
import * as m from 'motion/react-m'
import { memo, useEffect, useRef, useState, type Ref } from 'react'
import { useLoja, useQtd } from '../lib/loja'
import { micro, mola, poucoMovimento, suave, voarParaCarrinho } from '../lib/movimento'
import { disponivel, maximo, motivoDoLimite, selo } from '../lib/regras'
import { ir } from '../lib/rota'
import { foto } from '../pecas/Foto'
import { Numero } from '../pecas/Numero'
import type { Material } from '../tipos'

export const Selo = ({ m: x, className = '' }: { m: Material; className?: string }) => {
  const s = selo(x)
  return s && <span className={`selo ${{ Novo: 'selo-novo', 'Últimas unidades': 'selo-ultimas', 'Sem saldo': 'selo-sem' }[s]} ${className}`}>{s}</span>
}

/** Botão + do card: soma um múltiplo, vira check e depois mostra quanto já foi. */
function Somar({ x, fotoRef }: { x: Material; fotoRef: React.RefObject<HTMLElement | null> }) {
  const qtd = useQtd(x.codigo), definir = useLoja((e) => e.definir), avisar = useLoja((e) => e.avisar)
  const [ok, setOk] = useState(false)
  const [ref, animar] = useAnimate<HTMLButtonElement>()
  const t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const somar = () => {
    if (qtd + x.multiplo > maximo(x)) {
      avisar(`${x.nome}: ${motivoDoLimite(x).toLowerCase()}`)
      if (!poucoMovimento()) animar(ref.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.25 })
      return
    }
    definir(x.codigo, qtd + x.multiplo)
    voarParaCarrinho(fotoRef.current, foto(x.codigo))
    setOk(true); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 750)
  }
  const estado = ok ? 'ok' : qtd ? 'qtd' : 'mais'
  return (
    <button ref={ref} type="button" onClick={somar} aria-label={`Adicionar ${x.multiplo} de ${x.nome}${qtd ? `. Já tem ${qtd} no carrinho` : ''}`}
      className={`grid h-11 min-w-11 place-items-center rounded-xl px-2 text-[15px] font-bold transition-colors ${qtd ? 'bg-acao text-sobre-acao' : 'bg-[var(--botao)] text-tinta'}`} style={{ boxShadow: 'var(--sombra)' }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span key={estado} className="grid place-items-center" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={micro}>
          {estado === 'ok' ? <Check size={22} strokeWidth={3} /> : estado === 'qtd' ? <Numero n={qtd} /> : <Plus size={22} />}
        </m.span>
      </AnimatePresence>
    </button>
  )
}

interface Props { x: Material; i: number; compacto: boolean; animar: boolean; ref?: Ref<HTMLLIElement> }

export const Cartao = memo(function Cartao({ x, i, compacto, animar, ref }: Props) {
  const d = disponivel(x), fotoRef = useRef<HTMLDivElement>(null)
  const abrir = () => ir(`m-${x.codigo}`)
  const imagem = (
    <m.div ref={fotoRef} layoutId={`foto-${x.codigo}`} className="h-full w-full" transition={mola}>
      <img className={`foto aproxima ${compacto ? 'p-1' : 'p-2 md:p-3'}`} src={foto(x.codigo)} alt={`Foto ilustrativa: ${x.nome}`} width={400} height={400} loading={i < 6 ? 'eager' : 'lazy'} fetchPriority={i < 2 ? 'high' : undefined} decoding="async" />
    </m.div>
  )
  const saldo = (
    <span className={d ? 'text-suave' : 'font-semibold text-erro'}>
      {d ? <><strong className="num text-[17px] font-bold text-tinta">{d.toLocaleString('pt-BR')}</strong> {d === 1 ? 'disponível' : 'disponíveis'}</> : 'Sem saldo'}
    </span>
  )
  const movimento = {
    layout: animar ? ('position' as const) : false,
    initial: animar ? { opacity: 0, y: 18 } : false as const,
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: 0.12 } },
    transition: { duration: 0.32, ease: suave, delay: Math.min(i, 9) * 0.035, layout: { duration: 0.34, ease: suave } },
  }

  if (compacto) return (
    <m.li ref={ref} {...movimento} className={`cartao relative flex items-center gap-3 border-b border-linha py-2.5 ${d ? '' : 'esgotado'}`}>
      <div className="nicho h-[68px] w-[68px] shrink-0">{imagem}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-suave">{x.marca}</p>
        <h2 className="text-base font-semibold leading-snug tracking-normal [font-stretch:100%]"><button type="button" className="after:absolute after:inset-0 text-left" onClick={abrir}>{x.nome}</button></h2>
        <p className="text-sm">{saldo}{selo(x) === 'Últimas unidades' && <span className="font-semibold">, últimas</span>}</p>
      </div>
      {d > 0 && <div className="relative z-10"><Somar x={x} fotoRef={fotoRef} /></div>}
    </m.li>
  )

  return (
    <m.li ref={ref} {...movimento} className={`cartao relative ${d ? '' : 'esgotado'}`}>
      <div className="nicho aspect-square">
        {imagem}
        <Selo m={x} className="absolute left-2 top-2" />
        {d > 0 && <div className="absolute bottom-2 right-2 z-10"><Somar x={x} fotoRef={fotoRef} /></div>}
      </div>
      <div className="px-0.5 pt-2.5">
        <p className="text-sm text-suave">{x.marca}</p>
        <h2 className="mt-0.5 text-base font-semibold leading-snug tracking-normal [font-stretch:100%]"><button type="button" className="after:absolute after:inset-0 text-left" onClick={abrir}>{x.nome}</button></h2>
        <p className="mt-1 text-sm">{saldo}</p>
      </div>
    </m.li>
  )
})

export function Esqueletos({ compacto }: { compacto: boolean }) {
  return (
    <div role="status" aria-label="Carregando materiais" className={compacto ? 'grade-lista' : 'grade'}>
      {Array.from({ length: 10 }, (_, i) => compacto
        ? <div key={i} className="flex items-center gap-3 border-b border-linha py-2.5"><div className="esqueleto h-[68px] w-[68px] !rounded-2xl" /><div className="flex-1 space-y-2"><div className="esqueleto h-3 w-16" /><div className="esqueleto h-4 w-3/4" /><div className="esqueleto h-3 w-24" /></div></div>
        : <div key={i}><div className="esqueleto aspect-square !rounded-2xl" /><div className="space-y-2 pt-3"><div className="esqueleto h-3 w-16" /><div className="esqueleto h-4 w-11/12" /><div className="esqueleto h-4 w-24" /></div></div>)}
    </div>
  )
}

import { Plus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { memo, useRef, type Ref } from 'react'
import { useEmCaixa, useLoja, useQtd } from '../lib/loja'
import { elastica, inclinar, micro, mola, suave, voarParaCarrinho } from '../lib/movimento'
import { deCaixaEmCaixa, maximo, selo } from '../lib/regras'
import { ir } from '../lib/rota'
import { Foto, foto } from '../pecas/Foto'
import { Quantidade } from '../pecas/Quantidade'
import type { Material } from '../tipos'

export const Selo = ({ m: x, className = '' }: { m: Material; className?: string }) => {
  const s = selo(x)
  return s && <span className={`selo ${{ Novo: 'selo-novo', 'Últimas unidades': 'selo-ultimas', 'Sem saldo': 'selo-sem' }[s]} ${className}`}>{s}</span>
}

/** Um toque no + coloca 1. Depois ele se abre em − número +, sem sair do catálogo. */
function Somar({ x, fotoRef }: { x: Material; fotoRef: React.RefObject<HTMLElement | null> }) {
  const qtd = useQtd(x.codigo), emCaixa = useEmCaixa(x.codigo), definir = useLoja((e) => e.definir), passou = qtd > maximo(x)
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {qtd && !passou ? (
        <m.div key="qtd" className="origin-right" initial={{ scaleX: 0.35, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} exit={{ scaleX: 0.35, opacity: 0 }} transition={elastica}><Quantidade m={deCaixaEmCaixa(x, emCaixa)} valor={qtd} minimo={0} noCard mudar={(q) => definir(x.codigo, q)} /></m.div>
      ) : (
        <m.button key="mais" type="button" className="grid h-12 w-12 place-items-center rounded-full bg-[#f4f7f1] text-[#0f3a1b] shadow-lg shadow-black/30" aria-label={`Adicionar ${x.nome}`} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={micro}
          onClick={() => { definir(x.codigo, x.multiplo); voarParaCarrinho(fotoRef.current, foto(x)) }}><Plus size={24} /></m.button>
      )}
    </AnimatePresence>
  )
}

interface Props { x: Material; i: number; compacto: boolean; animar: boolean; ref?: Ref<HTMLLIElement> }

/** Com número quando o administrador deixa ver, sem número quando não. */
export const Saldo = ({ x }: { x: Material }) => x.situacao === 'acabou'
  ? <span className="font-semibold text-erro">Sem saldo</span>
  : x.disponivel === undefined ? <span className="font-semibold text-marca">Disponível</span>
    : <span className="text-suave"><strong className="num text-[17px] font-bold text-tinta">{x.disponivel.toLocaleString('pt-BR')}</strong> {x.disponivel === 1 ? 'disponível' : 'disponíveis'}</span>

export const Cartao = memo(function Cartao({ x, i, compacto, animar, ref }: Props) {
  const tem = x.situacao !== 'acabou', fotoRef = useRef<HTMLDivElement>(null)
  const abrir = () => ir(`m-${x.codigo}`)
  const imagem = (
    <m.div layoutId={`foto-${x.codigo}`} className="h-full w-full overflow-hidden" style={{ borderRadius: compacto ? 14 : 20 }} transition={mola}>
      <Foto x={x} alt={`Foto ilustrativa: ${x.nome}`} cedo={i < 4} className="aproxima" />
    </m.div>
  )
  const movimento = {
    layout: animar ? ('position' as const) : false,
    initial: animar ? { opacity: 0, y: 26, scale: 0.97 } : false as const,
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, scale: 0.94, transition: { duration: 0.14 } },
    transition: { duration: 0.42, ease: suave, delay: Math.min(i, 9) * 0.045, layout: { duration: 0.38, ease: suave } },
  }

  if (compacto) return (
    <m.li ref={ref} {...movimento} className={`cartao relative flex items-center gap-3.5 border-b border-linha py-2.5 ${tem ? '' : 'esgotado'}`}>
      <div ref={fotoRef} className="h-[84px] w-[68px] shrink-0">{imagem}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-suave">{x.marca}{(x.pier || x.sap) && <span className="num">, {x.pier || x.sap}</span>}</p>
        <h2 className="font-sans text-base font-semibold leading-snug tracking-normal"><button type="button" className="after:absolute after:inset-0 text-left" onClick={abrir}>{x.nome}</button></h2>
        <p className="text-sm"><Saldo x={x} />{x.situacao === 'ultimas' && <span className="font-semibold">, últimas</span>}</p>
      </div>
      {tem && <div className="relative z-10"><Somar x={x} fotoRef={fotoRef} /></div>}
    </m.li>
  )

  return (
    <m.li ref={ref} {...movimento} className={`cartao relative ${tem ? '' : 'esgotado'}`} {...inclinar}>
      <div ref={fotoRef} className="cartaz inclina" style={{ boxShadow: 'var(--sombra)' }}>
        {imagem}<span aria-hidden className="brilho" />
        <Selo m={x} className="absolute left-2.5 top-2.5" />
      </div>
      {/* o + fica fora da área que inclina, para o clique não fugir do cursor */}
      {tem && <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-[4/5]"><div className="pointer-events-auto absolute bottom-2.5 right-2.5"><Somar x={x} fotoRef={fotoRef} /></div></div>}
      <div className="px-1 pt-3">
        <p className="text-sm text-suave">{x.marca}{(x.pier || x.sap) && <span className="num">, {x.pier || x.sap}</span>}</p>
        <h2 className="mt-0.5 font-sans text-base font-semibold leading-snug tracking-normal md:text-[17px]"><button type="button" className="after:absolute after:inset-0 text-left" onClick={abrir}>{x.nome}</button></h2>
        <p className="mt-1 text-sm"><Saldo x={x} /></p>
      </div>
    </m.li>
  )
})

export function Esqueletos({ compacto }: { compacto: boolean }) {
  return (
    <div role="status" aria-label="Carregando materiais" className={compacto ? 'grade-lista' : 'grade'}>
      {Array.from({ length: 10 }, (_, i) => compacto
        ? <div key={i} className="flex items-center gap-3 border-b border-linha py-2.5"><div className="esqueleto h-[84px] w-[68px] !rounded-[14px]" /><div className="flex-1 space-y-2"><div className="esqueleto h-3 w-16" /><div className="esqueleto h-4 w-3/4" /><div className="esqueleto h-3 w-24" /></div></div>
        : <div key={i}><div className="esqueleto aspect-[4/5] !rounded-[20px]" /><div className="space-y-2 pt-3"><div className="esqueleto h-3 w-16" /><div className="esqueleto h-4 w-11/12" /><div className="esqueleto h-4 w-24" /></div></div>)}
    </div>
  )
}

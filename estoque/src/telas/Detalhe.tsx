import { ArrowLeft, Check, Maximize2, Minimize2, ShoppingBasket } from 'lucide-react'
import { AnimatePresence, useIsPresent } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState } from 'react'
import { useLoja, useQtd } from '../lib/loja'
import { micro, mola, tela, voarParaCarrinho } from '../lib/movimento'
import { disponivel, maximo, motivoDoLimite } from '../lib/regras'
import { voltar } from '../lib/rota'
import { BotaoCarrinho } from '../pecas/BotaoCarrinho'
import { Veu } from '../pecas/Camada'
import { foto } from '../pecas/Foto'
import { Quantidade } from '../pecas/Quantidade'
import type { Material } from '../tipos'
import { Selo } from './Cartao'

/** Foto grande. Toque amplia, arrastar passeia pela imagem. */
function FotoGrande({ x }: { x: Material }) {
  const [zoom, setZoom] = useState(false), [pronta, setPronta] = useState(false)
  const area = useRef<HTMLDivElement>(null), arrastou = useRef(false)
  const lado = () => (area.current?.offsetWidth ?? 0) * 0.65
  return (
    <div ref={area} className="relative aspect-square w-full">
      <m.div layoutId={`foto-${x.codigo}`} className="h-full w-full" transition={mola}>
        <div className="h-full w-full overflow-hidden rounded-2xl">
          <m.div className={`relative h-full w-full ${zoom ? 'cursor-grab touch-none' : 'cursor-zoom-in'}`}
            animate={zoom ? { scale: 2.3 } : { scale: 1, x: 0, y: 0 }} transition={mola}
            drag={zoom} dragConstraints={zoom ? { left: -lado(), right: lado(), top: -lado(), bottom: lado() } : undefined} dragElastic={0.1}
            onDragStart={() => { arrastou.current = true }}
            onClick={() => { if (arrastou.current) arrastou.current = false; else setZoom(!zoom) }}>
            <img className="foto p-4" src={foto(x.codigo)} alt={`Foto ilustrativa: ${x.nome}`} width={400} height={400} draggable={false} style={{ visibility: pronta ? 'hidden' : 'visible' }} />
            <img className="foto absolute inset-0 p-4" src={foto(x.codigo, 1200)} alt="" width={1200} height={1200} draggable={false} onLoad={() => setPronta(true)} style={{ visibility: pronta ? 'visible' : 'hidden' }} />
          </m.div>
        </div>
      </m.div>
      <button type="button" className="btn-icone !absolute bottom-3 right-3 bg-[var(--botao)] text-tinta" style={{ boxShadow: 'var(--sombra)' }} aria-label={zoom ? 'Reduzir foto' : 'Ampliar foto'} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        {zoom ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
      </button>
    </div>
  )
}

export function Detalhe({ x }: { x: Material }) {
  const noCarrinho = useQtd(x.codigo), definir = useLoja((e) => e.definir)
  const d = disponivel(x), resta = maximo(x) - noCarrinho
  const [qtd, setQtd] = useState(x.multiplo), [ok, setOk] = useState(false)
  const presente = useIsPresent(), ref = useRef<HTMLDivElement>(null), fotoRef = useRef<HTMLDivElement>(null), t = useRef(0)
  useEffect(() => { ref.current?.focus({ preventScroll: true }); return () => clearTimeout(t.current) }, [])

  const adicionar = () => {
    definir(x.codigo, noCarrinho + qtd)
    voarParaCarrinho(fotoRef.current, foto(x.codigo))
    setQtd(x.multiplo); setOk(true); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 1100)
  }
  const dados: [string, string][] = [
    ['Código', x.codigo], ['Dimensões', x.dimensoes],
    ...(x.multiplo > 1 ? [['Sai de', `${x.multiplo} em ${x.multiplo}`] as [string, string]] : []),
    ...(x.limite ? [['Limite por pedido', String(x.limite)] as [string, string]] : []),
  ]
  const entra = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.12 } }, transition: tela }

  return (
    <m.div layoutRoot className="fixed inset-0 z-40 md:grid md:place-items-center md:p-6" style={{ pointerEvents: presente ? 'auto' : 'none' }}>
      <Veu fechar={() => voltar()} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={x.nome} tabIndex={-1} className="relative flex h-full w-full flex-col outline-none md:h-auto md:max-h-[92dvh] md:max-w-[1040px]">
        <m.div {...entra} aria-hidden className="absolute inset-0 bg-fundo md:rounded-3xl" style={{ boxShadow: 'var(--sombra-alta)' }} />
        <m.div {...entra} className="relative z-10 flex items-center justify-between px-2 pb-1 pt-[max(8px,env(safe-area-inset-top))] md:px-4 md:pt-4">
          <button type="button" className="btn !px-2.5" onClick={() => voltar()}><ArrowLeft size={22} />Catálogo</button>
          <BotaoCarrinho className="mr-1" />
        </m.div>
        <m.div layoutScroll className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 md:grid md:grid-cols-2 md:gap-10 md:px-8 md:pb-8">
          <div className="relative mx-auto w-full max-w-[min(100%,50dvh)] md:max-w-none" ref={fotoRef}>
            <m.div {...entra} aria-hidden className="nicho !absolute inset-0" />
            <div className={d ? '' : 'esgotado'}><FotoGrande x={x} /></div>
          </div>
          <m.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ ...tela, delay: 0.06 }} className="flex flex-col pt-5 md:pt-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><p className="font-semibold text-marca">{x.marca}</p><Selo m={x} /></div>
            <h2 className="mt-2 text-[30px] md:text-[38px]">{x.nome}</h2>
            <p className="mt-4 flex items-baseline gap-2">
              <strong className={`num text-[44px] leading-none [font-stretch:122%] ${d ? '' : 'text-erro'}`}>{d.toLocaleString('pt-BR')}</strong>
              <span className="text-suave">{d === 1 ? 'disponível' : 'disponíveis'} agora</span>
            </p>
            {x.saldos.length > 0 && d > 0 && (
              <ul className="mt-3 space-y-1 text-[15px]" aria-label="Saldo por campanha">
                {x.saldos.map((s) => <li key={s.campanha} className="flex justify-between gap-4"><span className="text-suave">{s.campanha}</span><span className="num font-semibold">{(s.total - s.reservado).toLocaleString('pt-BR')}</span></li>)}
              </ul>
            )}
            <dl className="mt-5 border-t border-linha">
              {dados.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-linha py-2.5 text-[15px]"><dt className="text-suave">{k}</dt><dd className="num text-right font-semibold">{v}</dd></div>)}
            </dl>
            {x.observacoes && <p className="mt-4 text-[15px] text-suave">{x.observacoes}</p>}
          </m.div>
        </m.div>
        <m.div {...entra} className="relative border-t border-linha bg-superficie px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] md:rounded-b-3xl md:px-8 md:pb-5">
          {noCarrinho > 0 && <p className="num mb-2 text-[15px] text-suave">Já tem <strong className="text-tinta">{noCarrinho}</strong> no carrinho.{resta <= 0 && ` ${motivoDoLimite(x)}`}</p>}
          <div className="flex items-start justify-end gap-3">
            {resta > 0 && <Quantidade m={x} valor={Math.min(qtd, resta)} mudar={setQtd} teto={resta} />}
            <button type="button" className="btn btn-acao min-w-0 flex-1 md:max-w-72" disabled={resta <= 0 && !ok} onClick={adicionar}>
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span key={String(ok)} className="num flex items-center gap-2" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={micro}>
                  {ok ? <><Check size={22} strokeWidth={3} />Adicionado</> : d === 0 ? 'Sem saldo' : resta <= 0 ? 'No limite' : <><ShoppingBasket size={20} />Adicionar</>}
                </m.span>
              </AnimatePresence>
            </button>
          </div>
        </m.div>
      </div>
    </m.div>
  )
}

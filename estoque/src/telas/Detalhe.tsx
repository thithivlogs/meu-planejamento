import { ArrowLeft, Check, Maximize2, Minimize2, ShoppingBasket, X } from 'lucide-react'
import { AnimatePresence, useIsPresent } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, useState } from 'react'
import { useEmCaixa, useLoja, useQtd } from '../lib/loja'
import { micro, mola, tela, voarParaCarrinho } from '../lib/movimento'
import { codigoDe, maximo, motivoDoLimite, nomeDaCaixa, porExtenso, temCaixa } from '../lib/regras'
import { voltar } from '../lib/rota'
import { BotaoCarrinho } from '../pecas/BotaoCarrinho'
import { useLargo, Veu } from '../pecas/Camada'
import { Foto, foto } from '../pecas/Foto'
import { Medida, QuantidadeNaMedida } from '../pecas/Medida'
import type { Material } from '../tipos'
import { Selo } from './Cartao'

/** Foto grande. Toque amplia, arrastar passeia pela imagem. */
function FotoGrande({ x }: { x: Material }) {
  const [zoom, setZoom] = useState(false), [pronta, setPronta] = useState(false)
  const area = useRef<HTMLDivElement>(null), arrastou = useRef(false)
  const w = () => (area.current?.offsetWidth ?? 0) * 0.65, h = () => (area.current?.offsetHeight ?? 0) * 0.65
  return (
    <div ref={area} className="relative h-full w-full">
      <m.div layoutId={`foto-${x.codigo}`} className="h-full w-full overflow-hidden" style={{ borderRadius: 24 }} transition={mola}>
        <m.div className={`relative h-full w-full ${zoom ? 'cursor-grab touch-none' : 'cursor-zoom-in'}`}
          animate={zoom ? { scale: 2.3 } : { scale: 1, x: 0, y: 0 }} transition={mola}
          drag={zoom} dragConstraints={zoom ? { left: -w(), right: w(), top: -h(), bottom: h() } : undefined} dragElastic={0.1}
          onDragStart={() => { arrastou.current = true }}
          onClick={() => { if (arrastou.current) arrastou.current = false; else setZoom(!zoom) }}>
          <Foto x={x} alt={`Foto ilustrativa: ${x.nome}`} cedo />
          <span className="absolute inset-0 transition-opacity duration-200" style={{ opacity: pronta ? 1 : 0 }}><Foto x={x} tam="g" cedo onLoad={() => setPronta(true)} /></span>
        </m.div>
      </m.div>
      <button type="button" className="btn-icone !absolute bottom-3 right-3 bg-[#f4f7f1] text-[#0f3a1b] shadow-lg shadow-black/30" aria-label={zoom ? 'Reduzir foto' : 'Ampliar foto'} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        {zoom ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
      </button>
    </div>
  )
}

export function Detalhe({ x }: { x: Material }) {
  const noCarrinho = useQtd(x.codigo), definir = useLoja((e) => e.definir)
  const tem = x.situacao !== 'acabou', d = x.disponivel, resta = maximo(x) - noCarrinho
  const jaEmCaixa = useEmCaixa(x.codigo), [quer, setQuer] = useState(jaEmCaixa), cabe = temCaixa(x) ? Math.floor(resta / x.caixa!) : 0, emCaixa = quer && cabe > 0, um = emCaixa ? x.caixa! : x.multiplo
  const [qtd, setQtd] = useState(um), [ok, setOk] = useState(false)
  const largo = useLargo(), presente = useIsPresent(), ref = useRef<HTMLDivElement>(null), fotoRef = useRef<HTMLDivElement>(null), t = useRef(0)
  useEffect(() => { ref.current?.focus({ preventScroll: true }); return () => clearTimeout(t.current) }, [])

  const adicionar = () => {
    // 2 caixas mais 6 unidades vira tudo em unidades
    const soma = noCarrinho + Math.min(qtd, resta)
    definir(x.codigo, soma, emCaixa && soma % x.caixa! === 0)
    voarParaCarrinho(fotoRef.current, foto(x))
    setQtd(um); setOk(true); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 1100)
  }
  const dados: [string, string][] = [
    ['Código', codigoDe(x)], ...(x.pier && x.sap ? [['Código SAP', x.sap] as [string, string]] : []), ...(x.dimensoes ? [['Dimensões', x.dimensoes] as [string, string]] : []),
    ...(x.medida && x.medida !== 'Unidade' ? [['Vai em', `${x.medida}. Pedir 1 é pedir 1 ${x.medida.toLowerCase()}`] as [string, string]] : []),
    ...(temCaixa(x) ? [['Vai em', `Unidade ou ${nomeDaCaixa(x)} com ${x.caixa}`] as [string, string]] : []),
    ...(x.multiplo > 1 ? [['Sai de', `${x.multiplo} em ${x.multiplo}`] as [string, string]] : []),
    ...(x.limite ? [['Limite por pedido', String(x.limite)] as [string, string]] : []),
  ]
  const entra = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.12 } }, transition: tela }
  const sobe = (i: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, transition: { duration: 0.1 } }, transition: { ...tela, delay: 0.08 + i * 0.05 } })

  const rodape = (
    <m.div {...entra} className="relative shrink-0 border-t border-linha px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] md:px-7 md:pb-6 md:pt-4">
      {noCarrinho > 0 && <p className="num mb-2 text-[15px] text-suave">Já tem <strong className="text-tinta">{temCaixa(x) ? porExtenso({ quantidade: noCarrinho, por: jaEmCaixa ? x.caixa : 0, embalagem: x.embalagem }) : noCarrinho}</strong> no carrinho.{resta <= 0 && ` ${motivoDoLimite(x)}`}</p>}
      {resta > 0 && temCaixa(x) && <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1"><Medida m={x} emCaixa={emCaixa} cabe={cabe} mudar={(v) => { setQuer(v); setQtd(v ? x.caixa! : x.multiplo) }} />{emCaixa && <p role="status" className="num text-[15px] text-suave">São {Math.min(qtd, cabe * x.caixa!).toLocaleString('pt-BR')} unidades</p>}</div>}
      <div className="flex items-start justify-end gap-3">
        {resta > 0 && <QuantidadeNaMedida m={x} emCaixa={emCaixa} valor={Math.min(qtd, emCaixa ? cabe * x.caixa! : resta)} mudar={setQtd} teto={resta} />}
        <button type="button" className="btn btn-acao !min-h-[52px] min-w-0 flex-1" disabled={resta <= 0 && !ok} onClick={adicionar}>
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span key={String(ok)} className="num flex items-center gap-2" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={micro}>
              {ok ? <><Check size={22} strokeWidth={3} />Adicionado</> : !tem ? 'Sem saldo' : resta <= 0 ? 'No limite' : <><ShoppingBasket size={20} />Adicionar</>}
            </m.span>
          </AnimatePresence>
        </button>
      </div>
    </m.div>
  )

  return (
    <m.div layoutRoot className="fixed inset-0 z-40 md:grid md:place-items-center md:p-6" style={{ pointerEvents: presente ? 'auto' : 'none' }}>
      <Veu fechar={() => voltar()} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={x.nome} tabIndex={-1} className="relative flex h-full w-full flex-col outline-none md:h-[min(90dvh,780px)] md:w-auto md:max-w-[min(1140px,100%)] md:flex-row">
        <m.div {...entra} aria-hidden className="absolute inset-0 bg-superficie md:rounded-[32px]" style={{ boxShadow: 'var(--sombra-alta)' }} />
        <m.div {...entra} className="relative z-10 flex items-center justify-between px-2 pb-1 pt-[max(8px,env(safe-area-inset-top))] md:absolute md:right-4 md:top-4 md:p-0">
          <button type="button" className="btn !px-2.5 md:!hidden" onClick={() => voltar()}><ArrowLeft size={22} />Catálogo</button>
          <BotaoCarrinho className="mr-1 md:mr-0" />
          <button type="button" className="btn-icone max-md:!hidden" aria-label="Fechar" onClick={() => voltar()}><X size={22} /></button>
        </m.div>
        <m.div layoutScroll className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain md:contents">
          <div ref={fotoRef} className={`relative mx-auto aspect-[4/5] w-full max-w-[min(calc(100%-24px),46dvh)] shrink-0 md:m-4 md:h-[calc(100%-32px)] md:w-auto md:max-w-none ${tem ? '' : 'esgotado'}`}><FotoGrande x={x} /></div>
          <div className="relative flex flex-col md:min-h-0 md:w-[440px]">
            <div className="min-h-0 flex-1 px-4 pb-6 pt-5 md:overflow-y-auto md:px-7 md:pt-16">
              <m.div {...sobe(0)} className="flex flex-wrap items-center gap-x-3 gap-y-2"><p className="font-semibold text-marca">{x.marca}</p><Selo m={x} /></m.div>
              <m.h2 {...sobe(1)} className="mt-2 text-[32px] md:text-[40px]">{x.nome}</m.h2>
              <m.div {...sobe(2)} className="mt-4">
                {!tem ? <p className="numero text-[34px] text-erro">Sem saldo</p>
                  : d === undefined ? <><p className="numero text-[34px] text-marca">Disponível</p><p className="mt-1.5 text-[15px] text-suave">Peça o que precisa. O Trade confirma a quantidade.</p></>
                    : <p className="flex items-baseline gap-2"><strong className="numero text-[50px]">{d.toLocaleString('pt-BR')}</strong><span className="text-suave">{d === 1 ? 'disponível' : 'disponíveis'} agora</span></p>}
              </m.div>
              {tem && (
                <m.ul {...sobe(3)} className="mt-3 space-y-1 text-[15px]" aria-label="Campanhas">
                  {x.campanhas.map((s) => <li key={s.nome} className="flex justify-between gap-4"><span className="text-suave">{s.nome}</span><span className="num font-semibold">{s.disponivel?.toLocaleString('pt-BR') ?? (s.tem ? 'Tem' : 'Acabou')}</span></li>)}
                </m.ul>
              )}
              <m.dl {...sobe(4)} className="mt-5 border-t border-linha">
                {dados.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-linha py-2.5 text-[15px]"><dt className="text-suave">{k}</dt><dd className="num text-right font-semibold">{v}</dd></div>)}
              </m.dl>
              {x.observacoes && <m.p {...sobe(5)} className="mt-4 text-[15px] text-suave">{x.observacoes}</m.p>}
            </div>
            {largo && rodape}
          </div>
        </m.div>
        {!largo && rodape}
      </div>
    </m.div>
  )
}

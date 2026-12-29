import { LayoutGrid, Rows3, Search, SlidersHorizontal, UserRound, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SITE } from '../config/site'
import { useLoja, SEM_FILTROS } from '../lib/loja'
import { mola, tela } from '../lib/movimento'
import { bate } from '../lib/regras'
import { ir } from '../lib/rota'
import { Abas } from '../pecas/Abas'
import { Linhas } from '../pecas/Linhas'
import type { Material } from '../tipos'
import { Cartao, Esqueletos } from './Cartao'

const PAGINA = 60
let rolagem = 0
const tem = (x: Material) => x.situacao !== 'acabou'

/** Capa com a cena de estúdio e a busca, que é por onde quase todo pedido começa. */
function Capa({ refBusca }: { refBusca: React.Ref<HTMLDivElement> }) {
  const s = useLoja((e) => e.sessao), busca = useLoja((e) => e.filtros.busca), filtrar = useLoja((e) => e.filtrar)
  const nome = s?.vendedor.nome.split(' ')[0]
  return (
    <div className="noite md:p-3 md:pl-0">
      <div className="relative overflow-hidden bg-[#07140b] text-white max-md:rounded-b-[28px] md:rounded-[28px]">
        <m.picture className="absolute inset-0 block md:left-[6%] md:-right-[2%]" initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: [0.2, 0.7, 0.2, 1] }}>
          <source media="(min-width: 768px)" srcSet="./cenas/larga.webp" /><img src="./cenas/alta.webp" alt="" className="h-full w-full object-cover max-md:object-[50%_100%] md:object-[50%_60%]" fetchPriority="high" />
        </m.picture>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(5_13_8/.94),rgb(5_13_8/.8)_42%,rgb(5_13_8/.1)_66%)] md:bg-[linear-gradient(to_right,#07140b_7%,rgb(7_20_11/.55)_38%,transparent_60%)]" />
        <div className="relative flex min-h-[380px] flex-col px-4 pb-4 pt-[max(10px,env(safe-area-inset-top))] md:min-h-[400px] md:justify-end md:p-10">
          <div className="mb-3 flex items-center justify-between md:hidden">
            <p className="font-titulo text-lg font-extrabold tracking-tight">{SITE.nome}</p>
            <button type="button" className="btn !min-h-11 !px-3 bg-black/35 text-[15px]" onClick={() => ir('pessoa')} aria-label={`${s?.vendedor.nome}, ${s?.vendedor.mesa}. Abrir opções`}><UserRound size={19} />Setor {s?.vendedor.setor}</button>
          </div>
          <h1 className="text-[38px] font-extrabold md:text-[clamp(38px,4.2vw,62px)]"><Linhas atraso={0.1}>{['O que vai para', `o PDV hoje${nome ? `, ${nome}` : ''}?`]}</Linhas></h1>
          <div ref={refBusca} className="relative mt-auto md:mt-7 md:max-w-[520px]">
            <Search aria-hidden size={21} className="pointer-events-none absolute left-5 top-[17px] text-[#3f5545]" />
            <input id="busca" type="search" className="h-14 w-full rounded-full border-0 bg-[#f4f7f1] pl-[52px] pr-14 text-[17px] text-[#0c1a11] placeholder:text-[#4a5b4e] [&::-webkit-search-cancel-button]:hidden" placeholder="Buscar por nome ou código" aria-label="Buscar por nome ou código" value={busca} onChange={(e) => filtrar({ busca: e.target.value })} enterKeyHint="search" autoComplete="off" />
            {busca && <button type="button" className="btn-icone !absolute right-1.5 top-1.5 text-[#0c1a11]" aria-label="Limpar busca" onClick={() => { filtrar({ busca: '' }); document.getElementById('busca')?.focus() }}><X size={20} /></button>}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Busca que abre: nasce do botão redondo quando a busca da capa já saiu da tela. */
function BuscaCurta({ aberta, abrir }: { aberta: boolean; abrir: (v: boolean) => void }) {
  const busca = useLoja((e) => e.filtros.busca), filtrar = useLoja((e) => e.filtrar), campo = useRef<HTMLInputElement>(null)
  useEffect(() => { if (aberta) campo.current?.focus({ preventScroll: true }) }, [aberta])
  return aberta ? (
    <m.div className="relative h-12 min-w-0 flex-1 origin-right overflow-hidden bg-alta" initial={{ clipPath: 'inset(0 0 0 calc(100% - 48px) round 24px)' }} animate={{ clipPath: 'inset(0 0 0 0% round 24px)' }} transition={tela} style={{ borderRadius: 24 }}>
      <Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-3.5 text-suave" />
      <input ref={campo} type="search" className="h-12 w-full rounded-full bg-transparent pl-11 pr-12 outline-offset-[-3px] placeholder:text-suave [&::-webkit-search-cancel-button]:hidden" placeholder="Buscar" aria-label="Buscar por nome ou código" value={busca} onChange={(e) => filtrar({ busca: e.target.value })} onKeyDown={(e) => { if (e.key === 'Escape') abrir(false) }} enterKeyHint="search" autoComplete="off" />
      <button type="button" className="btn-icone !absolute right-0.5 top-0.5" aria-label="Fechar busca" onClick={() => { filtrar({ busca: '' }); abrir(false) }}><X size={20} /></button>
    </m.div>
  ) : (
    <m.button type="button" className="btn-icone !h-12 !w-12 bg-alta" aria-label="Buscar" onClick={() => abrir(true)} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={mola}><Search size={20} /></m.button>
  )
}

export function Catalogo() {
  const materiais = useLoja((e) => e.materiais), erro = useLoja((e) => e.erroCatalogo), carregar = useLoja((e) => e.carregar)
  const f = useLoja((e) => e.filtros), filtrar = useLoja((e) => e.filtrar), compacto = useLoja((e) => e.compacto), alternar = useLoja((e) => e.alternarCompacto)
  const adiado = useDeferredValue(f)
  const [ate, setAte] = useState(PAGINA), [passou, setPassou] = useState(false), [curta, setCurta] = useState(false)
  const refBusca = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => { if (rolagem) scrollTo(0, rolagem); const g = () => { if (!document.getElementById('fundo')?.inert) rolagem = scrollY }; addEventListener('scroll', g, { passive: true }); return () => removeEventListener('scroll', g) }, [])
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { const fora = !e.isIntersecting && e.boundingClientRect.top < 0; setPassou(fora); if (!fora) setCurta(false) })
    o.observe(refBusca.current!)
    return () => o.disconnect()
  }, [])

  const marcas = useMemo(() => [...new Set(materiais?.map((x) => x.marca))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [materiais])
  const lista = useMemo(() => {
    const l = (materiais ?? []).filter((x) =>
      (!adiado.marca || x.marca === adiado.marca) && (!adiado.categoria || x.categoria === adiado.categoria) &&
      (!adiado.campanha || x.campanhas.some((s) => s.nome === adiado.campanha)) && (adiado.semSaldo || tem(x)) && bate(x, adiado.busca))
    if (adiado.ordem === 'nome') l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    // quantidade oculta vai para o fim: a posição na lista também entregaria o número
    else if (adiado.ordem === 'saldo') l.sort((a, b) => (b.disponivel ?? -1) - (a.disponivel ?? -1))
    else l.sort((a, b) => +tem(b) - +tem(a))
    return l
  }, [materiais, adiado])
  useEffect(() => setAte(PAGINA), [adiado])

  const extras = [f.categoria, f.campanha, !f.semSaldo && 'só com saldo'].filter(Boolean) as string[]
  const filtrou = extras.length > 0 || !!f.marca || !!f.busca

  return (
    <main>
      <Capa refBusca={refBusca} />
      <div className="sticky top-0 z-20 bg-fundo md:pt-1">
        <div className="miolo flex items-center gap-2 py-2.5 md:!px-3">
          {!curta && <Abas rotulo="Marca" opcoes={[['', 'Todas'], ...marcas.map((x): [string, string] => [x, x])]} valor={f.marca} mudar={(marca) => filtrar({ marca })} className="min-w-0 flex-1 max-md:-ml-2" />}
          <AnimatePresence initial={false} mode="popLayout">{passou && <BuscaCurta key={String(curta)} aberta={curta} abrir={setCurta} />}</AnimatePresence>
          <button type="button" className="btn relative !px-3.5 bg-alta max-md:!w-12 max-md:!px-0" aria-label={`Filtros${extras.length ? `, ${extras.length} ligados` : ''}`} onClick={() => ir('filtros')}>
            <SlidersHorizontal size={20} /><span className="max-md:hidden">Filtros</span>
            {extras.length > 0 && <span aria-hidden className="num grid h-[22px] min-w-[22px] place-items-center rounded-full bg-verde text-[13px] text-white max-md:absolute max-md:-right-1 max-md:-top-1">{extras.length}</span>}
          </button>
        </div>
      </div>

      <div className="miolo pb-36 pt-1 md:!px-3 md:pb-16">
        <div className="mb-3 flex min-h-11 items-center gap-3">
          <p role="status" className="num text-[15px] text-suave">{materiais && `${lista.length} ${lista.length === 1 ? 'material' : 'materiais'}`}{extras.length > 0 && ` em ${extras.join(', ')}`}</p>
          {filtrou && <button type="button" className="link text-marca" onClick={() => filtrar({ ...SEM_FILTROS, ordem: f.ordem })}>Limpar</button>}
          <button type="button" className="btn-icone -mr-2 ml-auto" aria-label={compacto ? 'Ver cards grandes' : 'Ver lista compacta'} onClick={alternar}>{compacto ? <LayoutGrid size={22} /> : <Rows3 size={22} />}</button>
        </div>

        {erro ? (
          <div className="py-16 text-center">
            <h2 className="text-2xl">O catálogo não carregou</h2>
            <p className="mb-5 mt-2 text-suave">Confira a internet e tente de novo.</p>
            <button type="button" className="btn btn-acao" onClick={carregar}>Tentar de novo</button>
          </div>
        ) : !materiais ? <Esqueletos compacto={compacto} /> : lista.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="text-2xl">Nenhum material encontrado</h2>
            <p className="mb-5 mt-2 text-suave">{f.busca ? `Nada combina com “${f.busca}” nesses filtros.` : 'Nada combina com esses filtros.'}</p>
            <button type="button" className="btn btn-quieto" onClick={() => filtrar(SEM_FILTROS)}>Ver todos os materiais</button>
          </div>
        ) : (
          <>
            <ul className={compacto ? 'grade-lista' : 'grade'} key={String(compacto)}>
              <AnimatePresence mode="popLayout">
                {lista.slice(0, ate).map((x, i) => <Cartao key={x.codigo} x={x} i={i} compacto={compacto} animar={lista.length <= PAGINA} />)}
              </AnimatePresence>
            </ul>
            {lista.length > ate && <button type="button" className="btn btn-quieto mx-auto mt-8 !flex" onClick={() => setAte(ate + PAGINA)}>Mostrar mais</button>}
          </>
        )}
      </div>
    </main>
  )
}

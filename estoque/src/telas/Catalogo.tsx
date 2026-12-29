import { LayoutGrid, Rows3, Search, SlidersHorizontal, X } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { useLoja, SEM_FILTROS } from '../lib/loja'
import { bate, disponivel } from '../lib/regras'
import { ir } from '../lib/rota'
import { Cartao, Esqueletos } from './Cartao'

const PAGINA = 60
let rolagem = 0

export function Catalogo() {
  const materiais = useLoja((e) => e.materiais), erro = useLoja((e) => e.erroCatalogo), carregar = useLoja((e) => e.carregar)
  const f = useLoja((e) => e.filtros), filtrar = useLoja((e) => e.filtrar), compacto = useLoja((e) => e.compacto), alternar = useLoja((e) => e.alternarCompacto)
  const nome = useLoja((e) => e.sessao?.vendedor.nome.split(' ')[0])
  const adiado = useDeferredValue(f)
  const [ate, setAte] = useState(PAGINA)

  useLayoutEffect(() => { if (rolagem) scrollTo(0, rolagem); const g = () => { if (!document.getElementById('fundo')?.inert) rolagem = scrollY }; addEventListener('scroll', g, { passive: true }); return () => removeEventListener('scroll', g) }, [])

  const marcas = useMemo(() => [...new Set(materiais?.map((x) => x.marca))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [materiais])
  const lista = useMemo(() => {
    const l = (materiais ?? []).filter((x) =>
      (!adiado.marca || x.marca === adiado.marca) && (!adiado.categoria || x.categoria === adiado.categoria) &&
      (!adiado.campanha || x.saldos.some((s) => s.campanha === adiado.campanha)) && (adiado.semSaldo || disponivel(x) > 0) && bate(x, adiado.busca))
    if (adiado.ordem === 'nome') l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    else if (adiado.ordem === 'saldo') l.sort((a, b) => disponivel(b) - disponivel(a))
    else l.sort((a, b) => +(disponivel(b) > 0) - +(disponivel(a) > 0)) // quem tem saldo primeiro
    return l
  }, [materiais, adiado])
  useEffect(() => setAte(PAGINA), [adiado])

  const extras = [f.categoria, f.campanha, !f.semSaldo && 'Só com saldo'].filter(Boolean) as string[]
  const filtrou = extras.length > 0 || f.marca || f.busca

  return (
    <main>
      <div className="na-faixa bg-faixa text-white">
        <div className="miolo pb-4 pt-3 md:pb-6 md:pt-8">
          <h1 className="text-[30px] md:text-[52px]">O que vai para o PDV hoje{nome ? `, ${nome}` : ''}?</h1>
        </div>
      </div>
      <div className="sticky top-0 z-20" style={{ boxShadow: '0 12px 20px -20px rgb(0 0 0 / .5)' }}>
        <div className="na-faixa bg-faixa text-white">
          <div className="miolo flex gap-2 pb-3 pt-2 md:pb-4">
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden size={20} className="pointer-events-none absolute left-3.5 top-3.5 text-suave" />
              <input id="busca" type="search" className="campo !border-transparent !pl-11 [&::-webkit-search-cancel-button]:hidden" placeholder="Buscar por nome ou código" aria-label="Buscar por nome ou código" value={f.busca} onChange={(e) => filtrar({ busca: e.target.value })} enterKeyHint="search" autoComplete="off" />
              {f.busca && <button type="button" className="btn-icone !absolute right-0.5 top-0.5 text-suave" aria-label="Limpar busca" onClick={() => { filtrar({ busca: '' }); document.getElementById('busca')?.focus() }}><X size={20} /></button>}
            </div>
            <button type="button" className="btn relative !px-3.5 border border-white/35 hover:bg-white/10" aria-label={`Filtros${extras.length ? `, ${extras.length} ligados` : ''}`} onClick={() => ir('filtros')}>
              <SlidersHorizontal size={20} /><span className="max-md:hidden">Filtros</span>
              {extras.length > 0 && <span aria-hidden className="num grid h-[22px] min-w-[22px] place-items-center rounded-full bg-white text-[13px] text-[#205527] max-md:absolute max-md:-right-1.5 max-md:-top-1.5">{extras.length}</span>}
            </button>
          </div>
        </div>
        <div className="bg-fundo">
          <div className="miolo rolagem py-2.5" role="group" aria-label="Marca">
            {['', ...marcas].map((x) => <button key={x} type="button" className="chip" aria-pressed={f.marca === x} onClick={() => filtrar({ marca: x })}>{x || 'Todas'}</button>)}
          </div>
        </div>
      </div>

      <div className="miolo pb-32 pt-2 md:pb-16 md:pt-4">
        <div className="mb-3 flex min-h-11 items-center gap-3">
          <p role="status" className="num text-[15px] text-suave">{materiais && `${lista.length} ${lista.length === 1 ? 'material' : 'materiais'}`}{extras.length > 0 && ` em ${extras.join(', ')}`}</p>
          {filtrou && <button type="button" className="min-h-11 text-[15px] font-semibold text-marca underline underline-offset-4" onClick={() => filtrar({ ...SEM_FILTROS, ordem: f.ordem })}>Limpar</button>}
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

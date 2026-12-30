import { ChevronDown, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { dataDe, porPdv } from '../../lib/excel'
import { semAcento } from '../../lib/regras'
import type { ApiAdmin } from '../../lib/api'
import type { Ficha, Saida } from '../../tipos'
import { ir } from '../../lib/rota'
import { diaCurto } from '../Pdv'
import { Consulta } from './Consulta'
import { PainelDaSaida } from './Controle'

const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n >= 1000 ? 0 : 2 })
const PASSO = 40

/** O que foi para cada PDV e quanto isso custou. */
export function Pdvs({ saidas, fichas, api, novo, rota, camada, trocar }: { rota: string; camada: boolean; trocar: (l: Saida[]) => void; saidas: Saida[] | null; fichas: Ficha[] | null; api: ApiAdmin; novo: boolean }) {
  const [busca, setBusca] = useState(''), [ano, setAno] = useState(''), [aberto, setAberto] = useState(''), [n, setN] = useState(PASSO)
  const termo = useDeferredValue(busca)
  const anos = useMemo(() => [...new Set(saidas?.map((s) => dataDe(s).slice(0, 4)))].filter(Boolean).sort().reverse(), [saidas])
  const lista = useMemo(() => {
    const p = semAcento(termo).split(/\s+/).filter(Boolean)
    return porPdv((saidas ?? []).filter((s) => !ano || dataDe(s).startsWith(ano))).filter((x) => { const a = semAcento(`${x.pdv} ${x.fantasia} ${x.cliente} ${x.canal}`); return p.every((t) => a.includes(t)) })
  }, [saidas, termo, ano])
  const atendidos = lista.filter((x) => x.unidades).length
  const unidades = lista.reduce((s, x) => s + x.unidades, 0), total = lista.reduce((s, x) => s + x.valor, 0), semValor = lista.some((x) => x.linhas.some((l) => l.situacao === 'Entregue' && !l.valor))
  return (
    <>
      <div inert={camada}>
      <h1 className="text-[38px] font-extrabold md:text-[56px]">PDVs</h1>
      <p className="mb-5 mt-3 text-suave"><strong className="numero text-[32px] text-tinta">{total ? reais(total) : unidades.toLocaleString('pt-BR')}</strong> {total ? 'em material entregue' : 'unidades entregues'} para {atendidos} {atendidos === 1 ? 'PDV' : 'PDVs'}</p>
      {novo && saidas && <Consulta api={api} saidas={saidas} fichas={fichas} achou={(k) => { setBusca(k); setAberto(k); setN(PASSO) }} />}
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-60"><Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-[15px] text-suave" /><input type="search" className="campo !rounded-full !pl-12" placeholder="Buscar por código, nome ou canal" aria-label="Buscar PDV" value={busca} onChange={(e) => { setBusca(e.target.value); setN(PASSO) }} /></div>
        <select className="campo !w-auto !rounded-full" aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)}><option value="">Todo o período</option>{anos.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      {semValor && <p className="mb-3 text-[15px] text-suave">{total ? 'Alguns materiais ainda estão sem valor cadastrado, então o total real é maior.' : 'Para ver quanto foi investido em reais, preencha o valor de cada material em Materiais.'}</p>}
      {!saidas ? <div role="status" aria-label="Carregando PDVs" className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="esqueleto h-20 !rounded-[20px]" />)}</div>
        : !lista.length ? <p className="py-16 text-center text-suave">Nenhum PDV encontrado.</p>
          : <ul>{lista.slice(0, n).map((x) => { const ab = aberto === x.chave; return (
            <li key={x.chave} className="border-b border-linha">
              <button type="button" aria-expanded={ab} className="flex w-full items-center gap-4 py-4 text-left" onClick={() => setAberto(ab ? '' : x.chave)}>
                <span className="min-w-0 flex-1"><strong className="block truncate">{x.fantasia || x.cliente || 'Sem nome'}</strong><span className="num block truncate text-[15px] text-suave">{[x.pdv, x.canal, x.ultima && `última saída em ${diaCurto(x.ultima)}`].filter(Boolean).join(', ')}</span></span>
                <span className="num shrink-0 text-right">{x.valor > 0 && <strong className="block">{reais(x.valor)}</strong>}<span className={x.valor ? 'block text-sm text-suave' : 'font-semibold'}>{x.unidades.toLocaleString('pt-BR')} un.</span></span>
                <ChevronDown aria-hidden size={20} className={`shrink-0 text-suave transition-transform ${ab ? 'rotate-180' : ''}`} />
              </button>
              {ab && <Itens linhas={x.linhas} abrir={novo} />}
            </li>) })}</ul>}
      {lista.length > n && <button type="button" className="btn btn-quieto mx-auto mt-5 !flex" onClick={() => setN(n + PASSO)}>Mostrar mais</button>}
      </div>
      <PainelDaSaida rota={rota} saidas={saidas} fichas={fichas} api={api} trocar={trocar} volta="admin-pdvs" />
    </>
  )
}

const COLUNAS = 'md:grid md:grid-cols-[minmax(0,1fr)_120px_120px_110px] md:items-center md:gap-x-4'

/** Cada material com a data em que foi pedido e a data em que saiu. No celular, as datas descem para baixo do nome. */
function Itens({ linhas, abrir }: { linhas: Saida[]; abrir: boolean }) {
  return (
    <div className="mb-4 rounded-[18px] bg-superficie px-4 py-2">
      <div aria-hidden className={`hidden border-b border-linha py-2 text-sm font-semibold text-suave ${COLUNAS}`}><span>Material</span><span>Pedido</span><span>Entrega</span><span className="text-right">Quantidade</span></div>
      <ul>{linhas.map((l) => {
        const saiu = l.situacao === 'Entregue', conteudo = (
          <>
            <span className="flex items-start justify-between gap-4 md:block"><span className="min-w-0"><span className="block font-medium">{l.material}</span><span className="block text-suave">{[l.situacao, l.pedido, l.motorista && `com ${l.motorista}`].filter(Boolean).join(', ')}</span></span><strong className="num md:hidden">{l.quantidade.toLocaleString('pt-BR')}</strong></span>
            <span className="num mt-1.5 grid grid-cols-2 gap-3 md:contents">
              <span><span className="block text-sm text-suave md:sr-only">Pedido</span>{diaCurto(l.criadoEm)}</span>
              <span><span className="block text-sm text-suave md:sr-only">Entrega</span>{l.data ? <>{diaCurto(l.data)}{!saiu && <span className="block text-sm text-suave">prevista</span>}</> : saiu ? <span className={abrir && !l.pedido ? 'font-semibold text-marca underline underline-offset-4' : 'text-suave'}>{abrir && !l.pedido ? 'Pôr a data' : 'Sem data'}</span> : <span className="text-suave">Ainda não saiu</span>}</span>
            </span>
            <span className="num hidden text-right md:block"><strong className="block">{l.quantidade.toLocaleString('pt-BR')}</strong>{l.valor > 0 && <span className="block text-sm text-suave">{reais(l.valor)}</span>}</span>
          </>
        )
        return <li key={l.id} className="border-b border-linha text-[15px] last:border-0">{abrir && !l.pedido ? <button type="button" className={`block w-full py-3 text-left ${COLUNAS}`} onClick={() => ir(`admin-s-${encodeURIComponent(l.id)}`)}>{conteudo}</button> : <div className={`py-3 ${COLUNAS}`}>{conteudo}</div>}</li>
      })}</ul>
    </div>
  )
}

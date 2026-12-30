import { LoaderCircle, Store, TriangleAlert } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useId, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useLoja } from '../lib/loja'
import { tela } from '../lib/movimento'
import { chaveCodigo, semAcento } from '../lib/regras'
import type { Cliente, Recebido } from '../tipos'

export interface Achado { chave: string; cliente: Cliente | null; recebidos: Recebido[]; regras?: Record<string, number> }
export const diaCurto = (s: string) => new Date(`${s.slice(0, 10)}T12:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
/** Frase do que o PDV já recebeu: "20 em 12/11/26" ou "4 a caminho". */
export const quando = (r: Recebido) => `${r.quantidade.toLocaleString('pt-BR')} ${r.situacao === 'Entregue' ? (r.data ? `em ${diaCurto(r.data)}` : r.pedidoEm ? `entregues, pedido de ${diaCurto(r.pedidoEm)}` : 'já entregues') : r.situacao === 'Aguardando estoque' ? 'aguardando estoque' : 'a caminho'}`

let carteira: { token: string; lista: Promise<Cliente[]> } | null = null

/** Código do PDV e nome fantasia. Achou na base, o canal e o nome do cliente aparecem sozinhos. */
export function Pdv({ codigo, fantasia, mudar, achou }: { codigo: string; fantasia: string; mudar: (x: { pdvCodigo?: string; pdvFantasia?: string }) => void; achou: (a: Achado | null) => void }) {
  const sessao = useLoja((e) => e.sessao)!, id = useId()
  const [achado, setAchado] = useState<Achado | null>(null), [erro, setErro] = useState(false), [vez, setVez] = useState(0)
  const [meus, setMeus] = useState<Cliente[]>([]), [aberta, setAberta] = useState(false), [marcado, setMarcado] = useState(0)
  const k = chaveCodigo(codigo), atual = achado?.chave === k ? achado : null, procurando = !!k && !atual && !erro

  useEffect(() => {
    if (carteira?.token !== sessao.token) carteira = { token: sessao.token, lista: api.carteira(sessao) }
    let vivo = true
    carteira.lista.then((l) => vivo && setMeus(l), () => { carteira = null })
    return () => { vivo = false }
  }, [sessao])

  useEffect(() => {
    setErro(false)
    if (!k) { setAchado(null); return achou(null) }
    let vivo = true
    const t = setTimeout(async () => {
      try {
        const r = await api.pdv(sessao, k)
        if (!vivo) return
        const a = { chave: k, ...r }
        setAchado(a); achou(a)
        if (r.cliente) mudar({ pdvFantasia: r.cliente.fantasia })
      } catch (e) { if (vivo) { useLoja.getState().tratar(e); setErro(true); achou(null) } }
    }, 450)
    return () => { vivo = false; clearTimeout(t) }
    // só o código dispara a busca
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, vez, sessao])

  const opcoes = useMemo(() => {
    const p = semAcento(fantasia).split(/\s+/).filter(Boolean)
    return p.join('').length < 2 || atual?.cliente ? [] : meus.filter((c) => { const a = semAcento(`${c.fantasia} ${c.nome}`); return p.every((x) => a.includes(x)) }).slice(0, 6)
  }, [fantasia, meus, atual])
  const escolher = (c: Cliente) => { setAberta(false); mudar({ pdvCodigo: c.codigo, pdvFantasia: c.fantasia }) }
  const mostrar = aberta && opcoes.length > 0

  return (
    <fieldset>
      <legend className="mb-3 font-titulo text-xl font-bold tracking-tight">Para qual PDV?</legend>
      <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
        <div>
          <label className="rotulo" htmlFor="cc">Código do PDV</label>
          <div className="relative"><input id="cc" className="campo num" inputMode="numeric" maxLength={20} autoComplete="off" required value={codigo} onChange={(e) => mudar({ pdvCodigo: e.target.value, ...(atual?.cliente && { pdvFantasia: '' }) })} />
            {procurando && <LoaderCircle aria-hidden size={18} className="absolute right-3.5 top-4 animate-spin text-suave" />}</div>
        </div>
        <div className="relative">
          <label className="rotulo" htmlFor="cn">Nome fantasia</label>
          <input id="cn" className="campo" maxLength={120} autoComplete="off" required role="combobox" aria-expanded={mostrar} aria-controls={`${id}l`} aria-autocomplete="list" aria-activedescendant={mostrar ? `${id}${marcado}` : undefined} readOnly={!!atual?.cliente} value={fantasia}
            onChange={(e) => { setAberta(true); setMarcado(0); mudar({ pdvFantasia: e.target.value }) }} onBlur={() => setAberta(false)}
            onKeyDown={(e) => {
              if (!mostrar) return
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setMarcado((marcado + (e.key === 'ArrowDown' ? 1 : opcoes.length - 1)) % opcoes.length) }
              if (e.key === 'Enter') { e.preventDefault(); escolher(opcoes[marcado]) }
              if (e.key === 'Escape') setAberta(false)
            }} />
          <ul id={`${id}l`} role="listbox" aria-label="Clientes do seu setor" hidden={!mostrar} className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-[18px] bg-alta p-1.5" style={{ boxShadow: 'var(--sombra-alta)' }}>
            {opcoes.map((c, i) => (
              <li key={c.codigo} id={`${id}${i}`} role="option" aria-selected={i === marcado} className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[13px] px-3 py-1.5 ${i === marcado ? 'bg-verde text-white' : ''}`} onPointerDown={(e) => e.preventDefault()} onPointerEnter={() => setMarcado(i)} onClick={() => escolher(c)}>
                <span className="min-w-0"><span className="block truncate font-semibold">{c.fantasia}</span><span className="block truncate text-sm opacity-80">{c.canal}</span></span><span className="num text-sm">{c.codigo}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div role="status">
        <AnimatePresence mode="popLayout" initial={false}>
          {erro ? <p key="erro" className="mt-3 text-[15px]">Não consegui conferir o PDV. <button type="button" className="link" onClick={() => setVez(vez + 1)}>Tentar de novo</button></p>
            : atual && (
              <m.div key={k} className="mt-4 rounded-[20px] bg-superficie p-4" style={{ boxShadow: 'var(--sombra)' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={tela}>
                {atual.cliente ? (
                  <div className="flex gap-3"><Store aria-hidden size={22} className="mt-0.5 shrink-0 text-marca" />
                    <dl className="grid flex-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                      <div><dt className="text-sm text-suave">Cliente</dt><dd className="font-semibold">{atual.cliente.nome || 'Sem nome na base'}</dd></div>
                      <div><dt className="text-sm text-suave">Canal</dt><dd className="font-semibold">{atual.cliente.canal || 'Sem canal na base'}</dd></div>
                    </dl></div>
                ) : <p className="flex gap-3 text-[15px]"><TriangleAlert aria-hidden size={21} className="shrink-0 text-erro" /><span><strong>Esse código não está na base de clientes.</strong> Confira o número. Se estiver certo, escreva o nome fantasia e envie mesmo assim.</span></p>}
                {atual.recebidos.length > 0 && <Historico lista={atual.recebidos} />}
              </m.div>
            )}
        </AnimatePresence>
      </div>
    </fieldset>
  )
}

function Historico({ lista }: { lista: Recebido[] }) {
  const [tudo, setTudo] = useState(false), ver = tudo ? lista : lista.slice(0, 4)
  return (
    <div className="mt-4 border-t border-linha pt-3">
      <h2 className="font-sans text-[15px] font-semibold tracking-normal">O que esse PDV já recebeu</h2>
      <ul>{ver.map((r, i) => <li key={i} className="flex justify-between gap-4 py-1.5 text-[15px]"><span className="min-w-0">{r.material}</span><span className="num shrink-0 text-suave">{quando(r)}</span></li>)}</ul>
      {lista.length > 4 && !tudo && <button type="button" className="link" onClick={() => setTudo(true)}>Ver os {lista.length}</button>}
    </div>
  )
}

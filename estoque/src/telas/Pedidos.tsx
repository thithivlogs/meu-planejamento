import { ArrowLeft, Check } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useLoja } from '../lib/loja'
import { suave, tela } from '../lib/movimento'
import { trocar, voltar } from '../lib/rota'
import { Miniatura } from '../pecas/Foto'
import { STATUS, type Pedido } from '../tipos'

const data = (s: string) => new Date(s.length === 10 ? `${s}T12:00` : s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

function Linha({ status }: { status: Pedido['status'] }) {
  const n = STATUS.indexOf(status as (typeof STATUS)[number])
  if (n < 0) return null
  return (
    <ol className="relative mt-4 grid grid-cols-4" aria-label={`Etapa atual: ${status}`}>
      <li aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[13px] h-1 rounded bg-linha">
        <m.div className="h-full origin-left rounded bg-marca" initial={{ scaleX: 0 }} whileInView={{ scaleX: n / 3 }} viewport={{ once: true }} transition={{ duration: 0.2 + n * 0.12, ease: suave }} />
      </li>
      {STATUS.map((s, i) => (
        <li key={s} className="relative flex flex-col items-center gap-1.5 px-0.5 text-center" aria-current={i === n ? 'step' : undefined}>
          <span className="relative grid h-[30px] w-[30px] place-items-center rounded-full border-2 border-linha bg-superficie">
            {i <= n && <m.span className="absolute -inset-0.5 grid place-items-center rounded-full bg-marca text-fundo" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.05 + i * 0.12, duration: 0.22, ease: suave }}><Check size={17} strokeWidth={3} /></m.span>}
          </span>
          <span className={`text-[13px] leading-tight ${i === n ? 'font-bold' : 'text-suave'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

function Cartao({ p, mudou }: { p: Pedido; mudou: (p: Pedido) => void }) {
  const [certeza, setCerteza] = useState(false), [indo, setIndo] = useState(false)
  const sessao = useLoja((e) => e.sessao)!, avisar = useLoja((e) => e.avisar), carregar = useLoja((e) => e.carregar)
  const cancelar = async () => {
    setIndo(true)
    try { mudou(await api.cancelar(sessao, p.numero)); avisar(`${p.numero} cancelado. O material voltou para o estoque.`); void carregar() } catch (e) { avisar((e as Error).message) }
    setIndo(false); setCerteza(false)
  }
  const parou = p.status === 'Recusado' || p.status === 'Cancelado'
  return (
    <li className="rounded-2xl bg-superficie p-4 md:p-6" style={{ boxShadow: 'var(--sombra)' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="num text-[26px]">{p.numero}</h2>
        <p className="text-[15px] text-suave">{data(p.criadoEm)}{p.clienteNome && `, ${p.clienteNome}`}</p>
      </div>
      {p.precisaEm && <p className="text-[15px] text-suave">Precisa até {data(p.precisaEm)}</p>}
      {parou ? <div className={`mt-3 rounded-xl p-3.5 ${p.status === 'Recusado' ? 'bg-erro-fundo' : 'bg-nicho'}`}><p className={`font-bold ${p.status === 'Recusado' ? 'text-erro' : ''}`}>{p.status}</p>{p.motivo && <p className="text-[15px]">{p.motivo}</p>}</div> : <Linha status={p.status} />}
      <ul className="mt-4 border-t border-linha">
        {p.itens.map((i) => <li key={i.codigo} className="flex items-center gap-3 border-b border-linha py-2"><Miniatura m={i} className="h-12 w-12" /><span className="min-w-0 flex-1 text-[15px] leading-snug">{i.nome}</span><strong className="num">{i.quantidade}</strong></li>)}
      </ul>
      {p.observacao && <p className="mt-3 break-words text-[15px] text-suave">{p.observacao}</p>}
      {p.status === 'Recebido' && (certeza
        ? <div className="mt-3 flex flex-wrap items-center gap-2"><p className="mr-auto font-semibold">Cancelar este pedido?</p><button type="button" className="btn btn-quieto" onClick={() => setCerteza(false)}>Manter</button><button type="button" className="btn bg-erro text-fundo" disabled={indo} onClick={cancelar}>Cancelar pedido</button></div>
        : <button type="button" className="mt-2 min-h-11 text-[15px] font-semibold text-suave underline underline-offset-4" onClick={() => setCerteza(true)}>Cancelar pedido</button>)}
    </li>
  )
}

export function Pedidos() {
  const sessao = useLoja((e) => e.sessao)!
  const [lista, setLista] = useState<Pedido[] | null>(null), [erro, setErro] = useState(false)
  const buscar = () => { setErro(false); api.meusPedidos(sessao).then(setLista, () => setErro(true)) }
  useEffect(buscar, [sessao])
  return (
    <m.main className="miolo !max-w-[760px] pb-32 pt-3 md:pt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
      <button type="button" className="btn -ml-2.5 !px-2.5" onClick={() => voltar()}><ArrowLeft size={22} />Voltar</button>
      <h1 className="mb-6 mt-2 text-[32px] md:text-[44px]">Meus pedidos</h1>
      {erro ? <p>Os pedidos não carregaram. <button type="button" className="min-h-11 font-bold underline" onClick={buscar}>Tentar de novo</button></p>
        : !lista ? <div role="status" aria-label="Carregando pedidos" className="space-y-4">{[0, 1].map((i) => <div key={i} className="space-y-4 rounded-2xl bg-superficie p-5"><div className="esqueleto h-7 w-32" /><div className="esqueleto h-10 w-full" /><div className="esqueleto h-12 w-full" /></div>)}</div>
          : lista.length === 0 ? <div className="py-10 text-center"><p className="mb-5 text-suave">Você ainda não fez nenhum pedido.</p><button type="button" className="btn btn-acao" onClick={() => trocar('inicio')}>Ver catálogo</button></div>
            : <ul className="space-y-4">{lista.map((p) => <Cartao key={p.numero} p={p} mudou={(novo) => setLista((l) => l!.map((x) => (x.numero === novo.numero ? { ...novo } : x)))} />)}</ul>}
    </m.main>
  )
}

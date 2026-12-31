import { Check } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { porExtenso } from '../lib/regras'
import { api } from '../lib/api'
import { useLoja } from '../lib/loja'
import { suave, tela } from '../lib/movimento'
import { trocar } from '../lib/rota'
import { Miniatura } from '../pecas/Foto'
import { Segurar } from '../pecas/Segurar'
import { STATUS, type Pedido } from '../tipos'

const data = (s: string) => new Date(s.length === 10 ? `${s}T12:00` : s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

function Linha({ status }: { status: Pedido['status'] }) {
  const n = STATUS.indexOf(status as (typeof STATUS)[number])
  if (n < 0) return null
  return (
    <ol className="relative mt-4 grid grid-cols-4" aria-label={`Etapa atual: ${status}`}>
      <li aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[13px] h-1 rounded bg-linha">
        <m.div className="h-full origin-left rounded bg-verde" initial={{ scaleX: 0 }} whileInView={{ scaleX: n / 3 }} viewport={{ once: true }} transition={{ duration: 0.2 + n * 0.12, ease: suave }} />
      </li>
      {STATUS.map((s, i) => (
        <li key={s} className="relative flex flex-col items-center gap-1.5 px-0.5 text-center" aria-current={i === n ? 'step' : undefined}>
          <span className="relative grid h-[30px] w-[30px] place-items-center rounded-full border-2 border-linha bg-superficie">
            {i <= n && <m.span className="absolute -inset-0.5 grid place-items-center rounded-full bg-verde text-white" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.05 + i * 0.12, duration: 0.22, ease: suave }}><Check size={17} strokeWidth={3} /></m.span>}
          </span>
          <span className={`text-[13px] leading-tight ${i === n ? 'font-bold' : 'text-suave'}`}>{s}</span>
        </li>
      ))}
    </ol>
  )
}

function Cartao({ p, mudou }: { p: Pedido; mudou: (p: Pedido) => void }) {
  const [indo, setIndo] = useState(false)
  const sessao = useLoja((e) => e.sessao)!, avisar = useLoja((e) => e.avisar), carregar = useLoja((e) => e.carregar), tratar = useLoja((e) => e.tratar)
  const cancelar = async () => {
    setIndo(true)
    try { mudou(await api.cancelar(sessao, p.numero)); avisar(`${p.numero} cancelado. O material voltou para o estoque.`); void carregar() } catch (e) { avisar(tratar(e)) }
    setIndo(false)
  }
  const parou = p.status === 'Recusado' || p.status === 'Cancelado'
  return (
    <li className="rounded-[24px] bg-superficie p-4 md:p-7" style={{ boxShadow: 'var(--sombra)' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="num text-[30px] font-extrabold">{p.numero}</h2>
        <p className="text-[15px] text-suave">{data(p.criadoEm)}, {p.pdv.fantasia}</p>
      </div>
      {(p.saidaEm || p.precisaEm) && <p className="text-[15px] text-suave">{p.saidaEm ? <strong className="text-tinta">{p.status === 'Entregue' ? 'Saiu' : 'Sai'} em {data(p.saidaEm)}</strong> : `Precisa até ${data(p.precisaEm!)}`}</p>}
      {parou ? <div className={`mt-3 rounded-xl p-3.5 ${p.status === 'Recusado' ? 'bg-erro-fundo' : 'bg-alta'}`}><p className={`font-bold ${p.status === 'Recusado' ? 'text-erro' : ''}`}>{p.status === 'Recusado' ? 'O Trade não pôde atender' : p.status}</p>{p.motivo && <p className="break-words text-[15px]"><strong>Motivo:</strong> {p.motivo}</p>}</div> : <Linha status={p.status} />}
      <ul className="mt-4 border-t border-linha">
        {p.itens.filter((i) => i.quantidade > 0).map((i) => <li key={i.id} className="flex items-center gap-3 border-b border-linha py-2"><Miniatura m={i} className="h-[60px] w-12" /><span className="min-w-0 flex-1 text-[15px] leading-snug">{i.nome}</span><strong className="num max-w-[42%] text-right text-[15px] leading-snug">{porExtenso(i)}</strong></li>)}
      </ul>
      {p.observacao && <p className="mt-3 break-words text-[15px] text-suave">{p.observacao}</p>}
      {p.status === 'Recebido' && <div className="mt-4 flex flex-wrap items-center justify-end gap-3"><p className="text-[15px] text-suave">Mudou de ideia?</p><Segurar fazer={cancelar} disabled={indo}>{indo ? 'Cancelando' : 'Segure para cancelar'}</Segurar></div>}
    </li>
  )
}

export function Pedidos() {
  const sessao = useLoja((e) => e.sessao)!
  const [lista, setLista] = useState<Pedido[] | null>(null), [erro, setErro] = useState(false)
  const buscar = () => { setErro(false); api.meusPedidos(sessao).then(setLista, (e) => { useLoja.getState().tratar(e); setErro(true) }) }
  useEffect(buscar, [sessao])
  return (
    <m.main className="miolo !max-w-[760px] pb-32 pt-3 md:pt-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={tela}>
      <h1 className="mb-6 mt-5 text-[38px] font-extrabold md:text-[56px]">Meus pedidos</h1>
      {erro ? <p>Os pedidos não carregaram. <button type="button" className="min-h-11 font-bold underline" onClick={buscar}>Tentar de novo</button></p>
        : !lista ? <div role="status" aria-label="Carregando pedidos" className="space-y-4">{[0, 1].map((i) => <div key={i} className="space-y-4 rounded-[24px] bg-superficie p-5"><div className="esqueleto h-7 w-32" /><div className="esqueleto h-10 w-full" /><div className="esqueleto h-12 w-full" /></div>)}</div>
          : lista.length === 0 ? <div className="py-10 text-center"><p className="mb-5 text-suave">Você ainda não fez nenhum pedido.</p><button type="button" className="btn btn-acao" onClick={() => trocar('inicio')}>Ver catálogo</button></div>
            : <ul className="space-y-4">{lista.map((p) => <Cartao key={p.numero} p={p} mudou={(novo) => setLista((l) => l!.map((x) => (x.numero === novo.numero ? { ...novo } : x)))} />)}</ul>}
    </m.main>
  )
}

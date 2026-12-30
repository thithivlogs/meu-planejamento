import { Search } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useDeferredValue, useMemo, useState } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { ABERTAS, dataDe } from '../../lib/excel'
import { useLoja } from '../../lib/loja'
import { livre, semAcento } from '../../lib/regras'
import { ir, voltar } from '../../lib/rota'
import { BotaoProgresso } from '../../pecas/BotaoProgresso'
import { Painel } from '../../pecas/Camada'
import type { Ficha, MudancaSaida, Saida } from '../../tipos'
import { diaCurto } from '../Pdv'
import { CampoData, Ligar, Transporte } from './Transporte'

const FILTROS = [...ABERTAS, 'Entregue', 'Desconsiderado', 'Cancelado'], PASSO = 40
const NOMES: Record<string, string> = { Entregue: 'Entregues', Programado: 'Para entregar' }
export const daPlanilha = (saidas: Saida[] | null) => saidas?.filter((s) => !s.pedido) ?? []

/** Linhas que vieram do controle de saída: o que falta entregar, verificar ou esperar chegar. */
export function Controle({ saidas }: { saidas: Saida[] | null }) {
  const [sit, setSit] = useState(ABERTAS[0]), [busca, setBusca] = useState(''), [n, setN] = useState(PASSO), termo = useDeferredValue(busca)
  const todas = useMemo(() => daPlanilha(saidas), [saidas])
  const lista = useMemo(() => {
    const p = semAcento(termo).split(/\s+/).filter(Boolean)
    return todas.filter((s) => s.situacao === sit && p.every((t) => semAcento(`${s.pdv} ${s.fantasia} ${s.cliente} ${s.material} ${s.vendedor}`).includes(t))).sort((a, b) => (sit === 'Entregue' ? dataDe(b).localeCompare(dataDe(a)) : dataDe(a).localeCompare(dataDe(b))))
  }, [todas, sit, termo])
  if (saidas && !todas.length) return <div className="py-14 text-center"><p className="mx-auto max-w-[44ch] text-suave">Aqui aparece o que falta entregar da sua planilha de controle.</p><button type="button" className="btn btn-acao mt-5" onClick={() => ir('admin-planilhas')}>Enviar a planilha</button></div>
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">{FILTROS.map((f) => { const q = todas.filter((s) => s.situacao === f).length; return q > 0 || f === sit ? <button key={f} type="button" className="chip" aria-pressed={f === sit} onClick={() => { setSit(f); setN(PASSO) }}>{NOMES[f] ?? f} <span className="num">{q}</span></button> : null })}</div>
      <div className="relative mb-2"><Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-[15px] text-suave" /><input type="search" className="campo !rounded-full !pl-12" placeholder="Buscar PDV, material ou vendedor" aria-label="Buscar no controle" value={busca} onChange={(e) => { setBusca(e.target.value); setN(PASSO) }} /></div>
      {!saidas ? <div role="status" aria-label="Carregando o controle" className="esqueleto h-40 !rounded-[22px]" /> : !lista.length ? <p className="py-14 text-center text-suave">Nada nesta situação.</p>
        : <ul>{lista.slice(0, n).map((s) => <li key={s.id} className="border-b border-linha"><button type="button" className="flex w-full items-center gap-4 py-3.5 text-left" onClick={() => ir(`admin-s-${encodeURIComponent(s.id)}`)}>
          <strong className="numero w-14 shrink-0 text-[26px]">{s.quantidade.toLocaleString('pt-BR')}</strong>
          <span className="min-w-0 flex-1"><strong className="block leading-snug">{s.material}</strong><span className="block truncate text-[15px] text-suave">{s.fantasia}{s.vendedor && !s.fantasia.startsWith('Interno') && `, ${s.vendedor}`}</span>{s.nota && <span className="block truncate text-[15px]">{s.nota}</span>}</span>
          <span className="num shrink-0 text-right text-sm text-suave">{diaCurto(dataDe(s))}</span></button></li>)}</ul>}
      {lista.length > n && <button type="button" className="btn btn-quieto mx-auto mt-5 !flex" onClick={() => setN(n + PASSO)}>Mostrar mais</button>}
    </>
  )
}

/** Fica fora da lista porque a lista trava enquanto o painel está aberto. */
export function PainelDaSaida({ rota, saidas, fichas, api, trocar, volta = 'admin' }: { volta?: string; rota: string; saidas: Saida[] | null; fichas: Ficha[] | null; api: ApiAdmin; trocar: (s: Saida[]) => void }) {
  const s = rota.startsWith('admin-s-') ? saidas?.find((x) => x.id === decodeURIComponent(rota.slice(8))) : undefined
  return <AnimatePresence>{s && <Linha key={s.id} volta={volta} s={s} fichas={fichas} saidas={saidas!} api={api} mudou={(l) => trocar(saidas!.map((x) => l.find((y) => y.id === x.id) ?? x))} />}</AnimatePresence>
}

function Linha({ s, fichas, saidas, api, mudou, volta }: { volta: string; s: Saida; fichas: Ficha[] | null; saidas: Saida[]; api: ApiAdmin; mudou: (l: Saida[]) => void }) {
  const [d, setD] = useState({ situacao: s.situacao, quantidade: String(s.quantidade), saidaEm: s.data, nota: s.nota ?? '', carro: s.carro ?? '', motorista: s.motorista ?? '', pier: !!s.pier, codigo: s.codigo })
  const [baixar, setBaixar] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), { avisar, tratar, carregar } = useLoja.getState()
  const entregue = s.situacao === 'Entregue', ficha = fichas?.find((f) => f.codigo === d.codigo), saindo = d.situacao === 'Entregue' && !entregue
  async function mandar(mais: Partial<MudancaSaida> = {}) {
    if (indo) return
    const quantidade = Number(d.quantidade)
    if (!entregue && (!Number.isInteger(quantidade) || quantidade < 1)) return setErro('Confira a quantidade.')
    setErro(''); setIndo(true)
    const { codigo, quantidade: _q, ...resto } = d, sai = saindo || mais.situacao === 'Entregue'
    try {
      mudou(await api.saida({ ids: [s.id], ...resto, ...(!entregue && { quantidade, codigo }), ...(!entregue && sai && { baixar }), ...mais }))
      avisar(sai && !entregue ? `Saída registrada${baixar ? ' e estoque baixado' : ''}.` : 'Controle atualizado.'); void carregar(); voltar(volta)
    } catch (e) { setErro(tratar(e)); setIndo(false) }
  }
  return (
    <Painel titulo={s.fantasia || s.cliente} fechar={() => voltar(volta)} rodape={<div className="flex gap-2">
      <BotaoProgresso type="button" estado={indo ? 'indo' : 'livre'} indo="Salvando" pronto="Pronto" className="flex-1" onClick={() => void mandar(entregue ? {} : { situacao: 'Entregue' })}>{entregue ? 'Salvar' : 'Confirmar saída'}</BotaoProgresso>
      {entregue ? <button type="button" className="btn btn-quieto" disabled={indo} onClick={() => void mandar({ situacao: 'Programado', saidaEm: '' })}>Desfazer saída</button> : <button type="button" className="btn btn-quieto" disabled={indo || saindo} onClick={() => void mandar()}>Só salvar</button>}</div>}>
      <div className="space-y-5">
        <div><p className="text-lg font-semibold leading-snug">{s.material}</p><p className="num text-[15px] text-suave">{[s.pdv, s.canal, s.vendedor, `pedido em ${diaCurto(s.criadoEm)}`].filter(Boolean).join(', ')}</p></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="rotulo" htmlFor="sit">Situação</label><select id="sit" className="campo !px-3" disabled={entregue} value={d.situacao} onChange={(e) => setD({ ...d, situacao: e.target.value })}>{[...ABERTAS, ...(entregue ? ['Entregue'] : []), 'Desconsiderado', 'Cancelado'].map((x) => <option key={x} value={x}>{x === 'Programado' ? 'Para entregar' : x}</option>)}</select></div>
          <div><label className="rotulo" htmlFor="qs">Quantidade{s.medida && s.medida !== 'Unidade' ? ` (${s.medida.toLowerCase()})` : ''}</label><input id="qs" className="campo num" inputMode="numeric" readOnly={entregue} value={d.quantidade} onChange={(e) => setD({ ...d, quantidade: e.target.value.replace(/\D/g, '').slice(0, 5) })} /></div>
        </div>
        <CampoData valor={d.saidaEm} mudar={(saidaEm) => setD({ ...d, saidaEm })} />
        <Transporte valor={d} mudar={(x) => setD({ ...d, ...x })} saidas={saidas} />
        {!entregue && <div className="rounded-[18px] bg-superficie p-4" style={{ boxShadow: 'var(--sombra)' }}>
          <label className="rotulo" htmlFor="qual">Qual é no estoque?</label>
          <select id="qual" className="campo !px-3" value={d.codigo} onChange={(e) => { setD({ ...d, codigo: e.target.value }); if (!e.target.value) setBaixar(false) }}><option value="">Não está no estoque</option>{fichas?.map((f) => <option key={f.codigo} value={f.codigo}>{`${f.nome} (${livre(f)} ${(f.medida ?? 'Unidade').toLowerCase()})`}</option>)}</select>
          <Ligar ligado={baixar} travado={!ficha} mudar={setBaixar}>Tirar do estoque ao confirmar a saída</Ligar>
          <p className="text-[15px] text-suave">Deixe desligado se a contagem já foi feita sem esse material.</p>
        </div>}
        <div><label className="rotulo" htmlFor="com">Comentário</label><textarea id="com" className="campo" rows={2} maxLength={400} value={d.nota} onChange={(e) => setD({ ...d, nota: e.target.value })} /></div>
      </div>
      <p role="alert" className="mt-4 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </Painel>
  )
}

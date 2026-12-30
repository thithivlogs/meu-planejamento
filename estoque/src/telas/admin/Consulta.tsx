import { CircleCheck, CircleX, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { veredito } from '../../lib/excel'
import { useLoja } from '../../lib/loja'
import { chaveCodigo } from '../../lib/regras'
import type { ClienteAdmin, Ficha, Saida } from '../../tipos'

const COR = { nao: 'bg-erro-fundo', atencao: 'bg-[#ffd27a] text-[#2e1f00]', livre: 'bg-verde text-white' }, ICONE = { nao: CircleX, atencao: TriangleAlert, livre: CircleCheck }

/** A aba "Consulta PDV": digita o código e já sabe se pode mandar. */
export function Consulta({ api, saidas, fichas, achou }: { api: ApiAdmin; saidas: Saida[]; fichas: Ficha[] | null; achou: (codigo: string) => void }) {
  const [codigo, setCodigo] = useState(''), [qual, setQual] = useState(''), [r, setR] = useState<{ k: string; cliente: ClienteAdmin | null } | null>(null), [erro, setErro] = useState('')
  const k = chaveCodigo(codigo), pronto = r?.k === k && !!k
  useEffect(() => {
    setErro(''); achou(k)
    if (!k) return
    let vivo = true
    const t = setTimeout(() => void api.pdv(k).then((cliente) => { if (vivo) setR({ k, cliente }) }, (e) => { if (vivo) setErro(useLoja.getState().tratar(e)) }), 450)
    return () => { vivo = false; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, api])
  const dele = saidas.filter((s) => k && chaveCodigo(s.pdv) === k), c = pronto ? r.cliente : null, canal = c?.canal || dele[0]?.canal || ''
  const v = pronto ? veredito(dele, canal, fichas?.find((f) => f.codigo === qual)) : null, Icone = v && ICONE[v.nivel]
  return (
    <section className="mb-9 rounded-[24px] bg-superficie p-5 md:p-7" style={{ boxShadow: 'var(--sombra)' }}>
      <h2 className="text-[26px]">Pode mandar para esse PDV?</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr]">
        <div><label className="rotulo" htmlFor="consulta">Código do PDV</label><div className="relative"><input id="consulta" className="campo num" inputMode="numeric" maxLength={20} autoComplete="off" value={codigo} onChange={(e) => setCodigo(e.target.value)} />{k && !pronto && !erro && <LoaderCircle aria-hidden size={18} className="absolute right-3.5 top-4 animate-spin text-suave" />}</div></div>
        <div><label className="rotulo" htmlFor="consulta-m">Material (opcional)</label><select id="consulta-m" className="campo !px-3" value={qual} onChange={(e) => setQual(e.target.value)}><option value="">Qualquer material</option>{fichas?.map((f) => <option key={f.codigo} value={f.codigo}>{f.nome}</option>)}</select></div>
      </div>
      <div role="status">
        {v && Icone && <p className={`mt-4 flex gap-3 rounded-xl p-4 font-semibold ${COR[v.nivel]}`}><Icone aria-hidden size={22} className="shrink-0" />{v.texto}</p>}
        {pronto && (c ? <p className="mt-3 text-[15px]"><strong>{c.fantasia}</strong><span className="text-suave">{[c.nome, c.canal || 'sem canal na base', c.vendedor || (c.setor && `setor ${c.setor}`)].filter(Boolean).map((x) => `, ${x}`).join('')}</span></p> : <p className="mt-3 text-[15px] text-suave">Esse código não está na base de clientes.</p>)}
      </div>
      <p role="alert" className="mt-3 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </section>
  )
}

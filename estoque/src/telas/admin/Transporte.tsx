import { CalendarDays } from 'lucide-react'
import { useId, useMemo } from 'react'
import type { Saida } from '../../tipos'

export const hoje = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
export function CampoData({ valor, mudar }: { valor: string; mudar: (v: string) => void }) {
  return (
    <div>
      <label className="rotulo flex items-center gap-2" htmlFor="saida"><CalendarDays size={18} />Data de saída</label>
      <div className="flex gap-2"><input id="saida" type="date" className="campo num flex-1" value={valor} onChange={(e) => mudar(e.target.value)} />{valor !== hoje() && <button type="button" className="btn btn-quieto" onClick={() => mudar(hoje())}>Hoje</button>}</div>
    </div>
  )
}

export const Ligar = ({ ligado, travado, mudar, children }: { ligado: boolean; travado?: boolean; mudar: (v: boolean) => void; children: string }) => (
  <button type="button" role="switch" aria-checked={ligado} disabled={travado} className="mt-1 flex min-h-12 w-full items-center justify-between gap-3 text-left font-medium disabled:opacity-55" onClick={() => mudar(!ligado)}>{children}<span aria-hidden className="chave" /></button>
)

interface Dados { carro: string; motorista: string; pier: boolean }
/** Quem levou e em que carro. Sugere os que já foram usados. */
export function Transporte({ valor, mudar, saidas, travado }: { valor: Dados; mudar: (x: Partial<Dados>) => void; saidas: Saida[] | null; travado?: boolean }) {
  const id = useId()
  const ja = useMemo(() => {
    const unicos = (k: 'carro' | 'motorista') => { const n = new Map<string, number>(); saidas?.forEach((s) => { const v = s[k]; if (v) n.set(v, (n.get(v) ?? 0) + 1) }); return [...n].sort((a, b) => b[1] - a[1]).slice(0, 12).map((x) => x[0]) }
    return { carro: unicos('carro'), motorista: unicos('motorista') }
  }, [saidas])
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">{([['motorista', 'Quem leva', 60], ['carro', 'Placa do carro', 20]] as const).map(([k, nome, max]) => <div key={k}><label className="rotulo" htmlFor={id + k}>{nome}</label><input id={id + k} className="campo" maxLength={max} autoComplete="off" list={`${id}l${k}`} readOnly={travado} value={valor[k]} onChange={(e) => mudar({ [k]: e.target.value })} /><datalist id={`${id}l${k}`}>{ja[k].map((x) => <option key={x} value={x} />)}</datalist></div>)}</div>
      <Ligar ligado={valor.pier} travado={travado} mudar={(pier) => mudar({ pier })}>Lançado no Pierserv</Ligar>
    </div>
  )
}

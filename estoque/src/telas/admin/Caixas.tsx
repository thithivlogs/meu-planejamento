import { useState } from 'react'
import type { ApiAdmin } from '../../lib/api'
import { useLoja } from '../../lib/loja'
import { voltar } from '../../lib/rota'
import { Painel } from '../../pecas/Camada'
import type { Ficha } from '../../tipos'

/** Ainda contado em caixa ou pacote, sem dizer quantas unidades vêm em cada. */
export const semConta = (f: Ficha) => !f.caixa && !!f.medida && f.medida !== 'Unidade'
const total = (f: Ficha) => f.saldos.reduce((s, x) => s + x.total, 0)

/** Uma lista só para dizer quantas unidades vêm em cada caixa, sem abrir material por material. */
export function Caixas({ fichas, api, trocar }: { fichas: Ficha[]; api: ApiAdmin; trocar: (f: Ficha[]) => void }) {
  // a lista fica parada enquanto grava, para as linhas não fugirem do dedo
  const [lista] = useState(() => fichas.filter(semConta)), [n, setN] = useState<Record<string, string>>({}), [feitos, setFeitos] = useState<string[]>([]), [indo, setIndo] = useState(false), [erro, setErro] = useState('')
  const vale = lista.filter((f) => Number(n[f.codigo]) > 0 && !feitos.includes(f.codigo))
  async function gravar() {
    setIndo(true); setErro('')
    let q = 0
    for (const f of vale) {
      try { trocar(await api.material({ codigo: f.codigo, caixa: Number(n[f.codigo]) })); setFeitos((l) => [...l, f.codigo]); q++ } catch (e) { setErro(`${f.nome}: ${useLoja.getState().tratar(e)}`); break }
    }
    setIndo(false)
    if (q) { useLoja.getState().avisar(q === 1 ? '1 material agora sai por unidade.' : `${q} materiais agora saem por unidade.`); if (q === lista.length - feitos.length) voltar('admin-materiais') }
  }
  return (
    <Painel titulo="Unidades por caixa" fechar={() => voltar('admin-materiais')} rodape={<button type="button" className="btn btn-acao w-full" disabled={!vale.length || indo} onClick={() => void gravar()}>{indo ? `Salvando, ${vale.length} na fila` : vale.length ? `Salvar ${vale.length}` : 'Salvar'}</button>}>
      <p className="text-[15px] text-suave">Diga quantas unidades vêm em cada caixa ou pacote. O estoque passa a contar por unidade e o vendedor escolhe como pedir. Se cada caixa é uma peça só, escreva 1.</p>
      <p className="mt-2 text-[15px] font-semibold">Pode preencher aos poucos. O que ficar em branco continua saindo por caixa.</p>
      <ul className="mt-3 border-t border-linha">{lista.map((f) => {
        const q = Number(n[f.codigo]) || 0, un = f.medida!.toLowerCase(), feito = feitos.includes(f.codigo)
        return (
          <li key={f.codigo} className="flex items-center gap-3 border-b border-linha py-3">
            <label htmlFor={`cx-${f.codigo}`} className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{f.nome}</span><span className="num text-[15px] text-suave">{feito ? 'Salvo' : `${total(f).toLocaleString('pt-BR')} ${un}${total(f) === 1 ? '' : 's'}${q ? ` viram ${(total(f) * q).toLocaleString('pt-BR')} unidades` : ''}`}</span></label>
            <input id={`cx-${f.codigo}`} className="campo num !min-h-12 !w-[92px] !px-2 text-center font-bold" inputMode="numeric" placeholder={`por ${un}`} disabled={feito || indo} value={n[f.codigo] ?? ''} onChange={(e) => setN({ ...n, [f.codigo]: e.target.value.replace(/^0+|\D/g, '').slice(0, 4) })} />
          </li>
        )
      })}</ul>
      <p role="alert" className="mt-3 text-[15px] font-medium text-erro empty:hidden">{erro}</p>
    </Painel>
  )
}

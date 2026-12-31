import { caixasQueCabem, emCaixas, maximo, nomeDaCaixa, temCaixa } from '../lib/regras'
import type { Material } from '../tipos'
import { Abas } from './Abas'
import { Quantidade } from './Quantidade'

/** Unidade ou caixa. Só aparece quando o Trade já disse quantas unidades vêm em cada caixa. */
export function Medida({ m, emCaixa, mudar, cabe = caixasQueCabem(m) }: { m: Material; emCaixa: boolean; mudar: (v: boolean) => void; cabe?: number }) {
  if (!temCaixa(m)) return null
  // sem uma caixa inteira no estoque, sobra pedir por unidade
  if (!cabe && !emCaixa) return <p className="text-[15px] text-suave">Pedindo por unidade. Não há {nomeDaCaixa(m)} fechad{nomeDaCaixa(m) === 'caixa' ? 'a' : 'o'} para esse pedido.</p>
  return <Abas rotulo={`Pedir ${m.nome} por`} opcoes={[['un', 'Unidade'], ['cx', `${m.embalagem ?? 'Caixa'} com ${m.caixa}`]]} valor={emCaixa ? 'cx' : 'un'} mudar={(v) => mudar(v === 'cx')} className="w-fit max-w-full rounded-full bg-alta p-1" />
}

/** − número + na medida escolhida. Recebe e devolve sempre em unidades. */
export function QuantidadeNaMedida({ m, emCaixa, valor, mudar, teto = maximo(m) }: { m: Material; emCaixa: boolean; valor: number; mudar: (n: number) => void; teto?: number }) {
  if (!emCaixa || !temCaixa(m)) return <Quantidade m={m} valor={valor} mudar={mudar} teto={teto} />
  return <Quantidade key="cx" m={emCaixas(m)} valor={valor / m.caixa!} mudar={(n) => mudar(n * m.caixa!)} teto={Math.floor(teto / m.caixa!)} />
}

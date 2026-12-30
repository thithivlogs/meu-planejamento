import { useMemo } from 'react'
import { SEM_FILTROS, useLoja, type Ordem } from '../lib/loja'
import { podeSair } from '../lib/regras'
import { voltar } from '../lib/rota'
import { Painel } from '../pecas/Camada'

const ORDENS: [Ordem, string][] = [['destaque', 'Destaques'], ['nome', 'Nome, A a Z'], ['saldo', 'Maior saldo']]

export function Filtros() {
  const todos = useLoja((e) => e.materiais), f = useLoja((e) => e.filtros), filtrar = useLoja((e) => e.filtrar)
  const { categorias, campanhas } = useMemo(() => {
    const materiais = (todos ?? []).filter(podeSair)
    const ord = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    // só campanhas que ainda têm material disponível
    return { categorias: ord(materiais.map((x) => x.categoria)), campanhas: ord(materiais.flatMap((x) => x.campanhas.filter((s) => s.tem).map((s) => s.nome))) }
  }, [todos])

  const grupo = (titulo: string, opcoes: string[], campo: 'categoria' | 'campanha') => (
    <fieldset className="mt-5">
      <legend className="rotulo">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {['', ...opcoes].map((o) => <button key={o} type="button" className="chip" aria-pressed={f[campo] === o} onClick={() => filtrar({ [campo]: o })}>{o || 'Todas'}</button>)}
      </div>
    </fieldset>
  )

  return (
    <Painel titulo="Filtros" rodape={
      <div className="flex gap-2">
        <button type="button" className="btn btn-quieto" onClick={() => filtrar({ ...SEM_FILTROS, busca: f.busca })}>Limpar</button>
        <button type="button" className="btn btn-acao flex-1" onClick={() => voltar()}>Ver materiais</button>
      </div>
    }>
      <fieldset className="mt-1">
        <legend className="rotulo">Ordenar por</legend>
        <div className="flex flex-wrap gap-2">{ORDENS.map(([o, t]) => <button key={o} type="button" className="chip" aria-pressed={f.ordem === o} onClick={() => filtrar({ ordem: o })}>{t}</button>)}</div>
      </fieldset>
      {grupo('Categoria', categorias, 'categoria')}
      {grupo('Campanha', campanhas, 'campanha')}
    </Painel>
  )
}

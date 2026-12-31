import { useSyncExternalStore } from 'react'

/** Rotas simples no "#": inicio, m-CODIGO, carrinho, filtros, pessoa, finalizar, enviado-NUMERO, pedidos, admin, admin-materiais, admin-pdvs, admin-planilhas, admin-m-CODIGO, admin-p-NUMERO, admin-s-ID, admin-avisos, admin-caixas, admin-equipe. */
const atual = () => decodeURIComponent(location.hash.slice(1)) || 'inicio'
const pilha = [atual()]
const ouvintes = new Set<() => void>()

addEventListener('hashchange', () => {
  const r = atual()
  if (pilha.at(-2) === r) pilha.pop()
  else if (pilha.at(-1) !== r) pilha.push(r)
  ouvintes.forEach((f) => f())
})

export const ir = (r: string) => { if (r !== atual()) location.hash = r }
export function trocar(r: string) {
  pilha[pilha.length - 1] = r
  location.replace(`#${r}`)
}
/** Volta no histórico quando dá, para o botão "voltar" do Android combinar com o da tela. */
export const voltar = (padrao = 'inicio') => (pilha.length > 1 ? history.back() : trocar(padrao))

export const useRota = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, atual)
/** Telas que abrem por cima do catálogo. */
export const ehCamada = (r: string) => r.startsWith('m-') || r.startsWith('admin-m-') || r.startsWith('admin-p-') || r.startsWith('admin-s-') || ['carrinho', 'filtros', 'pessoa', 'admin-avisos', 'admin-caixas', 'admin-equipe'].includes(r)

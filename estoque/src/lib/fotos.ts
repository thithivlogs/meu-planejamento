import { api } from './api'

/** Fotos enviadas ficam guardadas no aparelho e só baixam de novo quando mudam. */
const abrir = () => new Promise<IDBDatabase>((ok, nao) => { const r = indexedDB.open('estoque-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error) })
let db: Promise<IDBDatabase> | null = null
async function guardada(k: string) { try { const d = await (db ??= abrir()); return await new Promise<string | undefined>((ok) => { const r = d.transaction('f').objectStore('f').get(k); r.onsuccess = () => ok(r.result as string | undefined); r.onerror = () => ok(undefined) }) } catch { return undefined } }
async function guardar(k: string, v: string) { try { const d = await (db ??= abrir()); d.transaction('f', 'readwrite').objectStore('f').put(v, k) } catch { /* sem espaço ou bloqueado: baixa de novo depois */ } }

type Alvo = { codigo: string; versaoFoto?: string }
const memoria = new Map<string, string>()
const chave = (x: Alvo, tam: 'p' | 'g') => `${x.codigo}|${x.versaoFoto}|${tam}`
export const fotoPronta = (x: Alvo, tam: 'p' | 'g') => (x.versaoFoto ? memoria.get(chave(x, tam)) : undefined)

export async function buscarFotos(lista: Alvo[], tam: 'p' | 'g', token: string, admin: boolean, chegou: () => void) {
  const falta: Alvo[] = []
  for (const x of lista) {
    if (!x.versaoFoto || memoria.has(chave(x, tam))) continue
    const v = await guardada(chave(x, tam))
    if (v) memoria.set(chave(x, tam), v); else falta.push(x)
  }
  chegou()
  for (let i = 0; i < falta.length; i += 12) {
    const bloco = falta.slice(i, i + 12)
    try {
      const r = await api.fotos(token, bloco.map((x) => x.codigo), tam, admin)
      for (const x of bloco) if (r[x.codigo]) { memoria.set(chave(x, tam), r[x.codigo]); void guardar(chave(x, tam), r[x.codigo]) }
      chegou()
    } catch { return }
  }
}

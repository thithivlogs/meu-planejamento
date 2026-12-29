/** Guarda no aparelho e segue funcionando se o navegador bloquear o armazenamento. */
const reserva = new Map<string, string>()
const chave = (k: string) => `estoque:${k}`

export function ler<T>(k: string, padrao: T): T {
  let v: string | null | undefined
  try { v = localStorage.getItem(chave(k)) } catch { v = reserva.get(k) }
  try { return v ? (JSON.parse(v) as T) : padrao } catch { return padrao }
}
export function gravar(k: string, v: unknown) {
  const t = JSON.stringify(v)
  try { localStorage.setItem(chave(k), t) } catch { reserva.set(k, t) }
}
export function apagar(k: string) {
  try { localStorage.removeItem(chave(k)) } catch { reserva.delete(k) }
}

/** Guarda no aparelho e segue funcionando se o navegador bloquear o armazenamento ou ele encher. */
const reserva = new Map<string, string>()
const P = 'estoque:'

export function ler<T>(k: string, padrao: T): T {
  let v: string | null | undefined = reserva.get(k)
  try { v ??= localStorage.getItem(P + k); return v ? (JSON.parse(v) as T) : padrao } catch { return padrao }
}
/** Falso quando só coube na memória: vai embora ao fechar a página. */
export function gravar(k: string, v: unknown) {
  const t = JSON.stringify(v)
  try { localStorage.setItem(P + k, t); reserva.delete(k); return true } catch { reserva.set(k, t); return false }
}
export function apagar(k: string) {
  reserva.delete(k)
  try { localStorage.removeItem(P + k) } catch { /* sem acesso */ }
}
export function chaves(prefixo: string) {
  let l: string[] = []
  try { l = Object.keys(localStorage).filter((k) => k.startsWith(P + prefixo)).map((k) => k.slice(P.length)) } catch { /* sem acesso */ }
  return [...new Set([...l, ...[...reserva.keys()].filter((k) => k.startsWith(prefixo))])]
}

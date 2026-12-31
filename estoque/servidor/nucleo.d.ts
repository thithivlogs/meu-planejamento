import type { Aviso, Ficha, Material, Saldo } from '../src/tipos'
export type Linha = Record<string, unknown>
export interface Banco { t(nome: string): Linha[]; incluir(nome: string, o: Linha): Linha; alterar(nome: string, o: Linha, muda: Linha): void; trocar(nome: string, linhas: Linha[]): void; gravar(): void }
export interface Ambiente { banco: Banco; agora(): number; hoje(): string; assinar(t: string): string; marcaAdmin(): string; senhaConfere(s: string): boolean; tentativas(k: string): number; errou(k: string, segundos: number): void; registrar?(e: unknown): void; avisar?(m: Email): void; aviso: { ler(): Aviso; gravar(c: { para: string[]; ligado: boolean }): void; enviar(m: Email): string } }
export interface Email { pedido: string; rota: string; assunto: string; texto: string; html: string }
export function porExtenso(i: { quantidade: number; medida?: string; por?: number; embalagem?: string }): string
export const ABAS: Record<string, Record<string, '' | 'n' | 'b'>>
export const ESCREVE: string[]
export function atender(amb: Ambiente, req: { acao: string; dados?: unknown; token?: string }): { ok: true; dados: unknown } | { ok: false; erro: string; faltas?: unknown; sessao?: boolean; interno?: boolean }
export function semAcento(s: unknown): string
export function chaveCodigo(s: unknown): string
export function livre(f: Pick<Ficha, 'saldos'>): number
export function paraVendedor(f: Ficha): Material
export function repartir(saldos: Saldo[], qtd: number): { campanha: string; quantidade: number }[] | null
export function chaveMaterial(nome: unknown, marca?: unknown): string
export function medidaDe(v: unknown): string
export function regraDoCanal(canais: Record<string, number> | undefined, canal: string | undefined): number | undefined

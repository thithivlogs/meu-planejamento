// Imita só o que o Code.gs usa do Google, para testar o arquivo que vai ser colado de verdade.
import { createHmac, randomUUID } from 'node:crypto'
import { montar } from './montar.mjs'

class Folha {
  constructor(nome) { this.nome = nome; this.c = []; this.f = []; this.max = 1000 }
  getMaxRows() { return this.max }
  insertRowsAfter(_l, n) { this.max += n }
  getLastRow() { for (let i = this.c.length; i > 0; i--) if (this.c[i - 1]?.some((v) => v !== '' && v !== undefined)) return i; return 0 }
  getLastColumn() { return Math.max(0, ...this.c.map((l) => l?.length ?? 0)) }
  setFrozenRows() {} hideSheet() {}
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())) }
  getRange(l, c, nl = 1, nc = 1) {
    if (nl < 1 || nc < 1) throw new Error('O número de linhas no intervalo precisa ser pelo menos 1')
    if (l + nl - 1 > this.max) throw new Error('Fora da planilha')
    const cada = (f) => { for (let i = 0; i < nl; i++) for (let j = 0; j < nc; j++) f((this.c[l - 1 + i] ??= []), (this.f[l - 1 + i] ??= []), c - 1 + j, i, j) }
    const r = {
      getValues: () => { const v = Array.from({ length: nl }, () => []); cada((x, _f, k, i, j) => { v[i][j] = x[k] ?? '' }); return v },
      setValues: (v) => {
        if (v.length !== nl || v.some((x) => x.length !== nc)) throw new Error('O tamanho dos dados não bate com o intervalo')
        cada((x, f, k, i, j) => {
          const y = v[i][j]
          if (typeof y === 'string' && y.length > 50000) throw new Error('Célula com mais de 50000 caracteres')
          if (typeof y === 'string' && /^[=+]/.test(y)) throw new Error(`virou fórmula: ${y}`)
          // em célula comum o Google transforma texto em número ou data; em célula de texto, não
          x[k] = f[k] === '@' || typeof y !== 'string' ? y : /^\d+$/.test(y) ? Number(y) : /^\d{4}-\d\d-\d\d$/.test(y) ? new Date(`${y}T12:00:00Z`) : y.replace(/^'/, '')
        }); return r
      },
      setValue: (v) => r.setValues([[v]]),
      setNumberFormats: (v) => { cada((_x, f, k, i, j) => { f[k] = v[i][j] }); return r },
      setNumberFormat: (v) => { cada((_x, f, k) => { f[k] = v }); return r },
      clearContent: () => { cada((x, _f, k) => { x[k] = '' }); return r },
      setFontWeight: () => r, setBackground: () => r, setFontColor: () => r,
    }
    return r
  }
}

export function google() {
  const folhas = new Map(), props = new Map(), cache = new Map(), estado = { travas: 0, ocupada: false, resposta: '', avisos: [], emails: [], semEmail: '' }
  const ss = { getSheetByName: (n) => folhas.get(n) ?? null, insertSheet: (n) => { const f = new Folha(n); folhas.set(n, f); return f }, toast() {} }
  const ui = { ButtonSet: { OK_CANCEL: 1 }, Button: { OK: 1 }, prompt: () => ({ getSelectedButton: () => 1, getResponseText: () => estado.resposta }), alert: (t) => estado.avisos.push(t) }
  const mundo = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {}, getUi: () => ui },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => { const x = cache.get(k); return x && x.fim > Date.now() ? x.v : null }, put: (k, v, s) => cache.set(k, { v, fim: Date.now() + s * 1000 }) }) },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: (m) => { if (estado.semEmail) throw new Error(estado.semEmail); if (estado.travas) throw new Error('mandou email com a fila presa'); estado.emails.push(m) } },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (estado.ocupada) return false; estado.travas++; return true }, releaseLock: () => { estado.travas-- } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this } }) },
    Utilities: {
      Charset: { UTF_8: 1 }, sleep() {}, getUuid: () => randomUUID(),
      computeHmacSha256Signature: (t, k) => [...createHmac('sha256', k).update(t).digest()],
      base64Encode: (b) => Buffer.from(b).toString('base64'), base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      formatDate: (d, tz) => new Intl.DateTimeFormat('sv-SE', { timeZone: tz }).format(d),
    },
    console: { error: (e) => estado.avisos.push(e) },
  }
  const gs = new Function(...Object.keys(mundo), `${montar()}\nreturn { doPost, doGet, prepararPlanilha, definirSenha, onOpen, autorizarEmail }`)(...Object.values(mundo))
  return { ...gs, folhas, props, estado, enviar: async (req) => JSON.parse(gs.doPost({ postData: { contents: JSON.stringify(req) } }).t), senha: (s) => { estado.resposta = s; gs.definirSenha() } }
}

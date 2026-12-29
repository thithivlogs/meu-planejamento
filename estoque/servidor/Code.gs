/**
 * ESTOQUE TRADE, servidor no Google Planilhas. Arquivo gerado: não edite aqui, edite em estoque/servidor.
 *
 * Como instalar (uma vez só, no computador):
 * 1. Crie uma planilha nova no Google Planilhas, com o nome "Estoque Trade".
 * 2. Menu Extensões > Apps Script. Apague o que estiver lá, cole este arquivo inteiro e salve.
 * 3. Volte para a planilha e atualize a página. Aparece o menu "Estoque Trade".
 *    Clique em "1. Preparar planilha" (o Google pede autorização) e depois em "2. Definir senha do administrador".
 * 4. No Apps Script: Implantar > Nova implantação > engrenagem > "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implantar.
 * 5. Copie o "URL do app da Web", que termina em /exec.
 *
 * Atualizou o código? Implantar > Gerenciar implantações > lápis > Versão: Nova versão. O endereço continua o mesmo.
 */
// Regras do servidor. Roda igual no Google Apps Script e na demonstração do navegador.
// Não acessa planilha nem internet: recebe tudo pronto em "amb" (ver planilha.js e src/lib/demo.ts).

/** Abas da planilha e suas colunas. n = número, b = sim/não, o resto é texto. */
const ABAS = {
  Hierarquia: { setor: '', vendedor: '', mesa: '', pin: '', ativo: 'b' },
  Clientes: { codigo: '', fantasia: '', nome: '', canal: '', setor: '' },
  Materiais: { codigo: '', nome: '', marca: '', categoria: '', dimensoes: '', observacoes: '', custo: 'n', minimo: 'n', multiplo: 'n', limite: 'n', novo: 'b', mostrar: 'b', ativo: 'b', foto: '', criado_em: '' },
  Estoque: { codigo: '', campanha: '', total: 'n', reservado: 'n' },
  Pedidos: { numero: '', chave: '', criado_em: '', status: '', setor: '', vendedor: '', mesa: '', pdv: '', fantasia: '', cliente: '', canal: '', fora_da_base: 'b', repetido: '', precisa_em: '', saida_em: '', observacao: '', motivo: '', nota: '' },
  Saidas: { id: '', pedido: '', situacao: '', data: '', setor: '', vendedor: '', mesa: '', pdv: '', fantasia: '', cliente: '', canal: '', codigo: '', material: '', quantidade: 'n', custo: 'n', valor: 'n', origem: '', criado_em: '' },
  Movimentos: { quando: '', tipo: '', codigo: '', campanha: '', quantidade: 'n', pedido: '', motivo: '' },
  Fotos: { codigo: '', p: '', g1: '', g2: '', g3: '', g4: '', g5: '' },
}

const ABERTOS = ['Recebido', 'Em separação', 'Pronto para retirada']
const SITUACAO = { Recebido: 'Pedido novo', 'Em separação': 'Programado', 'Pronto para retirada': 'Programado', Entregue: 'Entregue', Recusado: 'Recusado', Cancelado: 'Cancelado' }
const DIA = /^\d{4}-\d{2}-\d{2}$/
const CELULA = 45000
const SESSAO_VENDEDOR = 30 * 864e5, SESSAO_ADMIN = 12 * 36e5
const PEDIDOS_POR_DIA = 40

const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Código do jeito que se compara: 00123, 123 e " 123 " são o mesmo. */
const chaveCodigo = (s) => String(s ?? '').trim().toUpperCase().replace(/^0+(?=.)/, '')
const chaveNome = (s) => semAcento(s).replace(/[^a-z0-9]+/g, ' ').trim()
const texto = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n || 120)

function falha(mensagem, extra) { const e = new Error(mensagem); e.publico = true; return Object.assign(e, extra) }

const livre = (f) => f.saldos.reduce((s, x) => s + Math.max(0, x.total - x.reservado), 0)

/** Monta a versão do vendedor. Se a quantidade é oculta, nenhum número de saldo vai junto. Custo nunca vai. */
function paraVendedor(f) {
  const { saldos, minimo, criadoEm: _c, mostrarQuantidade: ver, custo: _v, ativo: _a, ...dados } = f
  const d = livre(f), acabou = d < f.multiplo
  return {
    ...dados,
    situacao: acabou ? 'acabou' : ver && d <= minimo ? 'ultimas' : 'tem',
    ...(ver && { disponivel: d }),
    campanhas: saldos.map((s) => { const n = Math.max(0, s.total - s.reservado); return { nome: s.campanha, tem: n > 0, ...(ver && { disponivel: n }) } }),
  }
}

/** Divide a quantidade entre as campanhas, na ordem em que estão cadastradas. Nulo se não couber. */
function repartir(saldos, qtd) {
  const origem = []
  let falta = qtd
  for (const s of saldos) {
    const q = Math.min(falta, Math.max(0, s.total - s.reservado))
    if (q > 0) origem.push({ campanha: s.campanha, quantidade: q })
    falta -= q
  }
  return falta > 0 ? null : origem
}

/* ---------- entrada única ---------- */

const PUBLICAS = { ola, entrar, 'adm.entrar': admEntrar }
const VENDEDOR = { catalogo, fotos, carteira, pdv, criarPedido, meusPedidos, cancelar }
const ADMIN = { 'adm.pedidos': admPedidos, 'adm.fichas': (a) => fichas(a), 'adm.fotos': fotos, 'adm.saidas': (a) => a.banco.t('Saidas').map(saida), 'adm.base': admBase, 'adm.pedido': admPedido, 'adm.mudar': admMudar, 'adm.material': admMaterial, 'adm.importar': admImportar }
/** Ações que mexem em dados: o servidor só deixa rodar uma por vez. */
const ESCREVE = ['criarPedido', 'cancelar', 'adm.pedido', 'adm.mudar', 'adm.material', 'adm.importar']

const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k)

function atender(amb, req) {
  try {
    const acao = String((req && req.acao) || ''), d = (req && req.dados) || {}
    let r
    if (tem(PUBLICAS, acao)) r = PUBLICAS[acao](amb, d)
    else if (tem(VENDEDOR, acao)) r = VENDEDOR[acao](amb, d, vendedorDaSessao(amb, req.token))
    else if (tem(ADMIN, acao)) { adminDaSessao(amb, req.token); r = ADMIN[acao](amb, d) } else throw falha('Pedido desconhecido. Atualize a página.')
    amb.banco.gravar()
    return { ok: true, dados: r }
  } catch (e) {
    if (e && e.publico) return { ok: false, erro: e.message, faltas: e.faltas, sessao: e.sessao }
    if (amb.registrar) amb.registrar(e)
    return { ok: false, erro: 'O servidor não conseguiu responder agora. Tente de novo em instantes.', interno: true }
  }
}

function ola() { return { app: 'estoque-trade', versao: 1 } }

/* ---------- sessões ---------- */

function emitir(amb, tipo, id, marca, dura) {
  const fim = amb.agora() + dura, corpo = [tipo, encodeURIComponent(id), fim].join('.')
  return corpo + '.' + amb.assinar(corpo + '|' + marca)
}
function abrir(amb, token, tipo) {
  const p = String(token || '').split('.')
  if (p.length !== 4 || p[0] !== tipo || !(Number(p[2]) > amb.agora())) return null
  return { id: decodeURIComponent(p[1]), confere: (marca) => amb.assinar(p.slice(0, 3).join('.') + '|' + marca) === p[3] }
}
const acharSetor = (amb, setor) => amb.banco.t('Hierarquia').find((x) => x.ativo !== false && x.setor && chaveCodigo(x.setor) === chaveCodigo(setor))
// trocar o vendedor do setor ou o PIN derruba as sessões antigas
const marcaSetor = (h) => h.vendedor + '|' + h.pin
const pessoa = (h) => ({ setor: h.setor, nome: h.vendedor, mesa: h.mesa })

function vendedorDaSessao(amb, token) {
  const s = abrir(amb, token, 'v'), h = s && acharSetor(amb, s.id)
  if (!h || !s.confere(marcaSetor(h))) throw falha('Seu acesso venceu. Entre de novo com o código do setor.', { sessao: true })
  return pessoa(h)
}
function adminDaSessao(amb, token) {
  const s = abrir(amb, token, 'a')
  if (!s || !s.confere(amb.marcaAdmin())) throw falha('Seu acesso venceu. Entre de novo com a senha.', { sessao: true })
}

function entrar(amb, { setor, pin }) {
  if (!chaveCodigo(setor)) throw falha('Digite o código do seu setor.')
  if (amb.tentativas('setor') >= 40) throw falha('Muitas tentativas erradas. Espere 10 minutos e tente de novo.')
  const h = acharSetor(amb, setor)
  if (!h) { amb.errou('setor', 600); throw falha('Não achei esse setor. Confira o código ou fale com o Trade.') }
  if (h.pin) {
    if (!pin) return { precisaPin: true }
    const k = 'pin' + chaveCodigo(h.setor)
    if (amb.tentativas(k) >= 6) throw falha('Muitas tentativas erradas. Espere 15 minutos e tente de novo.')
    if (String(pin).trim() !== h.pin) { amb.errou(k, 900); throw falha('PIN não confere.') }
  }
  return { token: emitir(amb, 'v', h.setor, marcaSetor(h), SESSAO_VENDEDOR), vendedor: pessoa(h) }
}
function admEntrar(amb, { senha }) {
  if (!amb.marcaAdmin()) throw falha('A senha ainda não foi criada. Na planilha, abra o menu Estoque Trade e escolha "Definir senha do administrador".')
  if (amb.tentativas('admin') >= 8) throw falha('Muitas tentativas erradas. Espere 15 minutos e tente de novo.')
  if (!amb.senhaConfere(String(senha || ''))) { amb.errou('admin', 900); throw falha('Senha não confere.') }
  return { token: emitir(amb, 'a', 'admin', amb.marcaAdmin(), SESSAO_ADMIN) }
}

/* ---------- vendedor ---------- */

function fichas(amb) {
  const porCodigo = {}
  amb.banco.t('Estoque').forEach((s) => (porCodigo[s.codigo] = porCodigo[s.codigo] || []).push({ campanha: s.campanha, total: s.total || 0, reservado: s.reservado || 0 }))
  return amb.banco.t('Materiais').filter((x) => x.codigo).map((x) => ({
    codigo: x.codigo, nome: x.nome, marca: x.marca, categoria: x.categoria, dimensoes: x.dimensoes, observacoes: x.observacoes || undefined,
    multiplo: Math.max(1, x.multiplo || 1), limite: x.limite || undefined, novo: x.novo === true, versaoFoto: x.foto || undefined,
    minimo: x.minimo || 0, criadoEm: x.criado_em, mostrarQuantidade: x.mostrar !== false, custo: x.custo || 0, ativo: x.ativo !== false,
    saldos: porCodigo[x.codigo] || [],
  }))
}
function catalogo(amb, _d, v) { return { vendedor: v, materiais: fichas(amb).filter((f) => f.ativo).map(paraVendedor) } }

function fotos(amb, { codigos, tam }) {
  const quero = (codigos || []).slice(0, 20), r = {}
  amb.banco.t('Fotos').forEach((x) => { if (quero.includes(x.codigo)) r[x.codigo] = tam === 'g' ? [x.g1, x.g2, x.g3, x.g4, x.g5].join('') : x.p })
  return r
}

const cliente = (c) => ({ codigo: c.codigo, fantasia: c.fantasia, nome: c.nome, canal: c.canal })
/** Clientes do próprio setor, para achar pelo nome fantasia. Os outros só abrem pelo código exato. */
function carteira(amb, _d, v) { return amb.banco.t('Clientes').filter((c) => c.setor && chaveCodigo(c.setor) === chaveCodigo(v.setor)).map(cliente) }

function pdv(amb, { codigo }) {
  const k = chaveCodigo(codigo)
  if (!k) return { cliente: null, recebidos: [] }
  const c = amb.banco.t('Clientes').find((x) => chaveCodigo(x.codigo) === k)
  return { cliente: c ? cliente(c) : null, recebidos: recebidos(amb, k) }
}
/** O que o PDV já recebeu ou vai receber. Não diz quem pediu nem quanto custou. */
function recebidos(amb, k) {
  return amb.banco.t('Saidas').filter((s) => chaveCodigo(s.pdv) === k && s.quantidade > 0 && s.situacao !== 'Cancelado' && s.situacao !== 'Recusado')
    .map((s) => ({ codigo: s.codigo, material: s.material, quantidade: s.quantidade, situacao: s.situacao, data: s.data || (s.pedido ? s.criado_em.slice(0, 10) : '') }))
    .sort((a, b) => (b.data || '9').localeCompare(a.data || '9')).slice(0, 60)
}
const mesmo = (codigo, nome) => (r) => (r.codigo ? r.codigo === codigo : chaveNome(r.material) === chaveNome(nome))

function pedido(amb, p, admin, saidas) {
  const itens = (saidas || amb.banco.t('Saidas').filter((s) => s.pedido === p.numero)).map((s) => ({ id: s.id, codigo: s.codigo, nome: s.material, quantidade: s.quantidade, ...(admin && { custo: s.custo }) }))
  const r = { numero: p.numero, criadoEm: p.criado_em, status: p.status, pdv: { codigo: p.pdv, fantasia: p.fantasia, nome: p.cliente, canal: p.canal }, precisaEm: p.precisa_em || undefined, saidaEm: p.saida_em || undefined, observacao: p.observacao || undefined, motivo: p.motivo || undefined, itens }
  return admin ? { ...r, vendedor: { setor: p.setor, nome: p.vendedor, mesa: p.mesa }, foraDaBase: p.fora_da_base === true, repetido: p.repetido || undefined, nota: p.nota || undefined } : r
}
function pedidos(amb, lista, admin) {
  const por = {}
  amb.banco.t('Saidas').forEach((s) => { if (s.pedido) (por[s.pedido] = por[s.pedido] || []).push(s) })
  return lista.map((p) => pedido(amb, p, admin, por[p.numero] || [])).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
}
const doSetor = (amb, v) => amb.banco.t('Pedidos').filter((p) => chaveCodigo(p.setor) === chaveCodigo(v.setor))

function criarPedido(amb, d, v) {
  const b = amb.banco, meus = doSetor(amb, v), chave = texto(d.chave, 80)
  if (!chave) throw falha('Atualize a página e envie de novo.')
  const jaFeito = meus.find((p) => p.chave === chave)
  if (jaFeito) return pedido(amb, jaFeito)
  if (!Array.isArray(d.itens) || !d.itens.length) throw falha('O carrinho está vazio.')
  if (d.itens.length > 80) throw falha('São materiais demais para um pedido só. Divida em dois.')
  const hoje = amb.hoje()
  if (meus.filter((p) => amb.agora() - Date.parse(p.criado_em) < 864e5).length >= PEDIDOS_POR_DIA) throw falha('Seu setor já fez muitos pedidos hoje. Fale com o Trade.')

  const k = chaveCodigo(d.pdvCodigo)
  if (!k) throw falha('Informe o código do PDV.')
  const c = b.t('Clientes').find((x) => chaveCodigo(x.codigo) === k)
  const fantasia = c ? c.fantasia : texto(d.pdvFantasia)
  if (!fantasia) throw falha('Informe o nome fantasia do PDV.')
  const precisa = texto(d.precisaEm, 10)
  if (precisa && (!DIA.test(precisa) || precisa < hoje)) throw falha('A data em que precisa já passou. Escolha de hoje em diante.')

  const todas = fichas(amb), faltas = [], itens = [], vistos = {}
  for (const i of d.itens) {
    const codigo = String(i.codigo), quantidade = i.quantidade, m = todas.find((x) => x.codigo === codigo && x.ativo)
    if (!m) throw falha(`O material ${codigo.slice(0, 20)} saiu do catálogo.`)
    if (tem(vistos, codigo)) throw falha(`${m.nome} está repetido no pedido.`)
    vistos[codigo] = true
    if (!Number.isInteger(quantidade) || quantidade <= 0 || quantidade % m.multiplo) throw falha(m.multiplo > 1 ? `${m.nome} só sai de ${m.multiplo} em ${m.multiplo}.` : `Confira a quantidade de ${m.nome}.`)
    if (m.limite && quantidade > m.limite) throw falha(`${m.nome}: limite de ${m.limite} por pedido.`)
    const origem = repartir(m.saldos, quantidade)
    if (origem) itens.push({ m, quantidade, origem })
    else faltas.push({ codigo, nome: m.nome, ...(m.mostrarQuantidade && { disponivel: livre(m) }) })
  }
  if (faltas.length) throw falha('Não há saldo para tudo o que você pediu.', { faltas })

  const antes = recebidos(amb, k), agora = new Date(amb.agora()).toISOString()
  const n = b.t('Pedidos').reduce((x, p) => Math.max(x, Number(String(p.numero).replace(/\D/g, '')) || 0), 0) + 1
  const comum = { setor: v.setor, vendedor: v.nome, mesa: v.mesa, pdv: c ? c.codigo : texto(d.pdvCodigo, 30), fantasia, cliente: c ? c.nome : '', canal: c ? c.canal : '', criado_em: agora }
  const p = {
    ...comum, numero: 'TR-' + String(n).padStart(4, '0'), chave, status: 'Recebido', fora_da_base: !c, precisa_em: precisa, saida_em: '', motivo: '', nota: '',
    observacao: String(d.observacao ?? '').trim().slice(0, 400), repetido: itens.filter((i) => antes.some(mesmo(i.m.codigo, i.m.nome))).map((i) => i.m.nome).join(', ').slice(0, 1000),
  }
  b.incluir('Pedidos', p)
  itens.forEach((i, x) => {
    b.incluir('Saidas', { ...comum, id: p.numero + '/' + (x + 1), pedido: p.numero, situacao: SITUACAO.Recebido, data: '', codigo: i.m.codigo, material: i.m.nome, quantidade: i.quantidade, custo: i.m.custo, valor: centavos(i.quantidade * i.m.custo), origem: JSON.stringify(i.origem) })
    reservar(amb, i.m.codigo, i.origem, 1)
  })
  return pedido(amb, p)
}

function meusPedidos(amb, _d, v) { return pedidos(amb, doSetor(amb, v)).slice(0, 60) }

function cancelar(amb, { numero }, v) {
  const p = doSetor(amb, v).find((x) => x.numero === numero)
  if (!p) throw falha('Pedido não encontrado.')
  if (p.status === 'Cancelado') return pedido(amb, p)
  if (p.status !== 'Recebido') throw falha('Esse pedido já está em separação. Fale com o Trade.')
  trocarStatus(amb, p, 'Cancelado')
  return pedido(amb, p)
}

/* ---------- estoque ---------- */

const centavos = (n) => Math.round(n * 100) / 100
const origemDe = (s) => { try { return JSON.parse(s.origem || '[]') } catch (_e) { return [] } }

function reservar(amb, codigo, origem, sinal) {
  for (const o of origem) {
    const s = amb.banco.t('Estoque').find((x) => x.codigo === codigo && x.campanha === o.campanha)
    if (s) amb.banco.alterar('Estoque', s, { reservado: Math.max(0, (s.reservado || 0) + sinal * o.quantidade) })
  }
}
/** Tira (sinal 1) ou devolve (sinal -1) do total, quando o material sai de verdade. */
function baixar(amb, it, sinal, motivo) {
  for (const o of origemDe(it)) {
    const s = amb.banco.t('Estoque').find((x) => x.codigo === it.codigo && x.campanha === o.campanha)
    if (!s) continue
    amb.banco.alterar('Estoque', s, { total: Math.max(0, (s.total || 0) - sinal * o.quantidade), reservado: Math.max(0, (s.reservado || 0) - sinal * o.quantidade) })
    movimento(amb, sinal > 0 ? 'Saída' : 'Estorno', it.codigo, o.campanha, -sinal * o.quantidade, it.pedido, motivo)
  }
}
function movimento(amb, tipo, codigo, campanha, quantidade, ped, motivo) {
  amb.banco.incluir('Movimentos', { quando: new Date(amb.agora()).toISOString(), tipo, codigo, campanha, quantidade, pedido: ped || '', motivo: motivo || '' })
}

function trocarStatus(amb, p, novo, dados) {
  const b = amb.banco, velho = p.status, itens = b.t('Saidas').filter((s) => s.pedido === p.numero)
  if (novo !== velho) for (const it of itens) {
    if (novo === 'Entregue') baixar(amb, it, 1)
    else if (velho === 'Entregue') baixar(amb, it, -1, 'Entrega desfeita')
    else if (!ABERTOS.includes(novo)) reservar(amb, it.codigo, origemDe(it), -1)
  }
  b.alterar('Pedidos', p, { ...dados, status: novo })
  for (const it of itens) b.alterar('Saidas', it, { situacao: SITUACAO[novo], data: ABERTOS.includes(novo) || novo === 'Entregue' ? p.saida_em : '' })
}

/* ---------- administrador ---------- */

function admPedidos(amb) { return pedidos(amb, amb.banco.t('Pedidos'), true) }
const saida = (s) => ({ id: s.id, pedido: s.pedido, situacao: s.situacao, data: s.data, setor: s.setor, vendedor: s.vendedor, mesa: s.mesa, pdv: s.pdv, fantasia: s.fantasia, cliente: s.cliente, canal: s.canal, codigo: s.codigo, material: s.material, quantidade: s.quantidade, valor: s.valor || 0, criadoEm: s.criado_em })
function admBase(amb) { return { setores: amb.banco.t('Hierarquia').filter((x) => x.setor).map((h) => ({ setor: h.setor, vendedor: h.vendedor, mesa: h.mesa, pin: !!h.pin, ativo: h.ativo !== false })), clientes: amb.banco.t('Clientes').length, historico: amb.banco.t('Saidas').filter((s) => !s.pedido).length } }

function admPedido(amb, d) {
  const b = amb.banco, p = b.t('Pedidos').find((x) => x.numero === d.numero)
  if (!p) throw falha('Pedido não encontrado.')
  if (d.era && d.era !== p.status) throw falha(`Esse pedido mudou para "${p.status}" enquanto estava aberto aqui. Atualizei a tela, confira antes de seguir.`)
  const aberto = ABERTOS.includes(p.status), novo = d.status || p.status

  if (d.itens) {
    if (!aberto) throw falha('Esse pedido já foi fechado. Não dá para mudar as quantidades.')
    const linhas = b.t('Saidas').filter((s) => s.pedido === p.numero)
    if (!linhas.some((s) => { const i = d.itens.find((x) => x.id === s.id); return i ? i.quantidade > 0 : s.quantidade > 0 })) throw falha('Para zerar o pedido todo, use Recusar.')
    for (const i of d.itens) {
      const it = linhas.find((s) => s.id === i.id)
      if (!it || it.quantidade === i.quantidade) continue
      if (!Number.isInteger(i.quantidade) || i.quantidade < 0) throw falha(`Confira a quantidade de ${it.material}.`)
      reservar(amb, it.codigo, origemDe(it), -1)
      const f = fichas(amb).find((x) => x.codigo === it.codigo), origem = f && repartir(f.saldos, i.quantidade)
      if (!origem) throw falha(`${it.material}: só há ${f ? livre(f) : 0} no estoque para este pedido.`)
      reservar(amb, it.codigo, origem, 1)
      b.alterar('Saidas', it, { quantidade: i.quantidade, origem: JSON.stringify(origem), valor: centavos(i.quantidade * (it.custo || 0)) })
    }
  }

  const dados = {}
  if (d.nota !== undefined) dados.nota = String(d.nota).trim().slice(0, 400)
  if (d.saidaEm !== undefined) { if (d.saidaEm && !DIA.test(d.saidaEm)) throw falha('Confira a data de saída.'); dados.saida_em = d.saidaEm }
  if (novo !== p.status) {
    const volta = p.status === 'Entregue' && novo === 'Pronto para retirada'
    if (!volta && !(aberto && (ABERTOS.includes(novo) || novo === 'Entregue' || novo === 'Recusado'))) throw falha(`Um pedido "${p.status}" não pode virar "${novo}".`)
    if (novo === 'Entregue' && !(dados.saida_em ?? p.saida_em)) dados.saida_em = amb.hoje()
    if (novo === 'Recusado') { dados.motivo = texto(d.motivo, 300); if (!dados.motivo) throw falha('Escreva o motivo. O vendedor vai ver.') }
  }
  trocarStatus(amb, p, novo, dados)
  return pedido(amb, p, true)
}

function admMudar(amb, { codigos, mostrarQuantidade, foto }) {
  const b = amb.banco, alvo = b.t('Materiais').filter((x) => (codigos || []).includes(x.codigo))
  if (mostrarQuantidade !== undefined) alvo.forEach((x) => b.alterar('Materiais', x, { mostrar: !!mostrarQuantidade }))
  if (foto !== undefined) for (const x of alvo) {
    const velha = b.t('Fotos').find((f) => f.codigo === x.codigo), nova = { codigo: x.codigo, p: '', g1: '', g2: '', g3: '', g4: '', g5: '' }
    if (foto) {
      const boa = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/
      if (!boa.test(foto.p) || !boa.test(foto.g)) throw falha('Essa foto não abriu. Envie em JPG, PNG ou WebP.')
      if (foto.p.length > CELULA || foto.g.length > CELULA * 5) throw falha('A foto ficou pesada demais. Tente outra.')
      nova.p = foto.p
      for (let i = 0; i < 5; i++) nova['g' + (i + 1)] = foto.g.slice(i * CELULA, (i + 1) * CELULA)
    }
    if (velha) b.alterar('Fotos', velha, nova); else if (foto) b.incluir('Fotos', nova)
    b.alterar('Materiais', x, { foto: foto ? String(amb.agora()) : '' })
  }
  return fichas(amb)
}

const naoNegativo = (v, nome) => { const n = Number(v); if (!Number.isFinite(n) || n < 0) throw falha(`Confira o campo ${nome}.`); return n }

/** Cria ou atualiza um material. Em "saldos" vai a contagem física de cada campanha. */
function admMaterial(amb, d) {
  const b = amb.banco
  let m = d.codigo && b.t('Materiais').find((x) => x.codigo === d.codigo)
  if (d.codigo && !m) throw falha('Material não encontrado.')
  const nome = texto(d.nome ?? (m && m.nome))
  if (!nome) throw falha('Escreva o nome do material.')
  if (!m) m = b.incluir('Materiais', materialNovo(amb, codigoLivre(amb, nome), nome))
  const muda = { nome }
  for (const c of ['marca', 'categoria', 'dimensoes']) if (d[c] !== undefined) muda[c] = texto(d[c], 60)
  if (d.observacoes !== undefined) muda.observacoes = texto(d.observacoes, 300)
  if (d.custo !== undefined) muda.custo = centavos(naoNegativo(d.custo, 'custo'))
  for (const c of ['minimo', 'limite']) if (d[c] !== undefined) muda[c] = Math.floor(naoNegativo(d[c], c === 'minimo' ? 'estoque mínimo' : 'limite por pedido'))
  if (d.multiplo !== undefined) muda.multiplo = Math.max(1, Math.floor(naoNegativo(d.multiplo, 'múltiplo')))
  if (d.ativo !== undefined) muda.ativo = !!d.ativo
  b.alterar('Materiais', m, muda)
  for (const s of d.saldos || []) contar(amb, m.codigo, texto(s.campanha, 60) || 'Geral', s.total, texto(d.motivo, 200) || 'Ajuste no site')
  return fichas(amb)
}
function contar(amb, codigo, campanha, valor, motivo) {
  const b = amb.banco, total = naoNegativo(valor, 'quantidade'), s = b.t('Estoque').find((x) => x.codigo === codigo && x.campanha === campanha)
  if (!Number.isInteger(total)) throw falha('A quantidade em estoque tem que ser um número inteiro.')
  if (s && total < (s.reservado || 0)) throw falha(`Há ${s.reservado} unidades reservadas em pedidos abertos. O total não pode ficar abaixo disso.`)
  const antes = s ? s.total || 0 : 0
  if (s) b.alterar('Estoque', s, { total }); else b.incluir('Estoque', { codigo, campanha, total, reservado: 0 })
  if (total !== antes) movimento(amb, total > antes ? 'Entrada' : 'Ajuste', codigo, campanha, total - antes, '', motivo)
}
const materialNovo = (amb, codigo, nome) => ({ codigo, nome, marca: '', categoria: '', dimensoes: '', observacoes: '', custo: 0, minimo: 0, multiplo: 1, limite: 0, novo: false, mostrar: true, ativo: true, foto: '', criado_em: new Date(amb.agora()).toISOString() })
function codigoLivre(amb, nome) {
  const pre = (chaveNome(nome).replace(/[^a-z]/g, '').slice(0, 2) || 'mt').toUpperCase(), usados = new Set(amb.banco.t('Materiais').map((x) => x.codigo))
  let n = 1001
  while (usados.has(`${pre}-${n}`)) n++
  return `${pre}-${n}`
}

/* ---------- planilhas que entram ---------- */

/** Grava uma planilha já lida e conferida pela tela. Repetir a mesma planilha não duplica nada. */
function admImportar(amb, { tipo, linhas }) {
  if (!tem(IMPORTA, tipo)) throw falha('Tipo de planilha desconhecido.')
  if (!Array.isArray(linhas) || !linhas.length) throw falha('A planilha não tem nenhuma linha para importar.')
  if (linhas.length > 30000) throw falha('A planilha tem linhas demais. Envie só as colunas e linhas em uso.')
  return IMPORTA[tipo](amb, linhas)
}
function semRepetir(linhas, chave) { const m = new Map(); linhas.forEach((l) => { const k = chave(l); if (k) m.set(k, l) }); return [...m.values()] }

const IMPORTA = {
  // hierarquia e clientes: a planilha nova substitui a antiga por inteiro
  hierarquia(amb, linhas) {
    const pins = new Map(amb.banco.t('Hierarquia').map((h) => [chaveCodigo(h.setor), h]))
    const nova = semRepetir(linhas, (l) => (texto(l.vendedor) ? chaveCodigo(l.setor) : '')).map((l) => {
      const setor = texto(l.setor, 30), vendedor = texto(l.vendedor), velho = pins.get(chaveCodigo(setor))
      // o PIN continua o mesmo só se a pessoa continua no setor
      return { setor, vendedor, mesa: texto(l.mesa, 60), pin: texto(l.pin, 12) || (velho && chaveNome(velho.vendedor) === chaveNome(vendedor) ? velho.pin : ''), ativo: true }
    })
    if (!nova.length) throw falha('Nenhuma linha tem setor e nome do vendedor.')
    amb.banco.trocar('Hierarquia', nova)
    return { gravadas: nova.length }
  },
  clientes(amb, linhas) {
    const nova = semRepetir(linhas, (l) => (texto(l.fantasia) || texto(l.nome) ? chaveCodigo(l.codigo) : '')).map((l) => ({ codigo: texto(l.codigo, 30), fantasia: texto(l.fantasia) || texto(l.nome), nome: texto(l.nome), canal: texto(l.canal, 60), setor: texto(l.setor, 30) }))
    if (!nova.length) throw falha('Nenhuma linha tem código e nome do cliente.')
    amb.banco.trocar('Clientes', nova)
    return { gravadas: nova.length }
  },
  // materiais: atualiza os que já existem (por código ou nome) e cria os que faltam
  materiais(amb, linhas) {
    const b = amb.banco, porCodigo = new Map(), porNome = new Map(), soma = new Map(), codigos = new Set(b.t('Materiais').map((x) => x.codigo))
    b.t('Materiais').forEach((x) => { porCodigo.set(chaveCodigo(x.codigo), x); porNome.set(chaveNome(x.nome), x) })
    let novos = 0
    for (const l of linhas) {
      const nome = texto(l.nome), k = chaveCodigo(l.codigo)
      let m = (k && porCodigo.get(k)) || (!k && porNome.get(chaveNome(nome)))
      if (!m) {
        if (!nome) continue
        m = b.incluir('Materiais', materialNovo(amb, k ? texto(l.codigo, 30) : codigoLivre(amb, nome), nome)); novos++
        codigos.add(m.codigo); porCodigo.set(chaveCodigo(m.codigo), m); porNome.set(chaveNome(nome), m)
      }
      const muda = nome ? { nome } : {}
      for (const c of ['marca', 'categoria', 'dimensoes']) if (texto(l[c])) muda[c] = texto(l[c], 60)
      if (l.custo !== undefined && l.custo !== '') muda.custo = centavos(naoNegativo(l.custo, `custo de ${nome}`))
      b.alterar('Materiais', m, muda)
      if (l.quantidade !== undefined && l.quantidade !== '') {
        // o mesmo material em duas linhas soma
        const camp = texto(l.campanha, 60) || (b.t('Estoque').find((s) => s.codigo === m.codigo) || { campanha: 'Geral' }).campanha, x = m.codigo + '|' + camp
        soma.set(x, { m, camp, total: (soma.get(x) ? soma.get(x).total : 0) + naoNegativo(l.quantidade, `quantidade de ${m.nome}`) })
      }
    }
    for (const s of soma.values()) { try { contar(amb, s.m.codigo, s.camp, s.total, 'Contagem importada') } catch (e) { throw e.publico ? falha(`${s.m.nome}: ${e.message}`) : e } }
    return { gravadas: linhas.length, novos }
  },
  // histórico de saída: só registra o que foi para cada PDV, sem mexer no estoque contado
  saidas(amb, linhas) {
    const b = amb.banco, porCodigo = new Map(), porNome = new Map(), base = new Map(), vez = new Map(), agora = new Date(amb.agora()).toISOString()
    b.t('Materiais').forEach((x) => { porCodigo.set(chaveCodigo(x.codigo), x); porNome.set(chaveNome(x.nome), x) })
    b.t('Clientes').forEach((c) => base.set(chaveCodigo(c.codigo), c))
    const antigas = new Map(b.t('Saidas').map((s) => [s.id, s])), junto = []
    let gravadas = 0
    for (const l of linhas) {
      const k = chaveCodigo(l.pdv), material = texto(l.material), m = porCodigo.get(chaveCodigo(l.codigo)) || porNome.get(chaveNome(material))
      if ((!k && !texto(l.fantasia)) || (!material && !m)) continue
      const quantidade = naoNegativo(l.quantidade || 1, `quantidade de ${material}`), c = base.get(k), data = DIA.test(l.data || '') ? l.data : ''
      // a mesma linha ganha sempre o mesmo número, mesmo quando a data ou a situação muda depois
      const marca = [k || chaveNome(l.fantasia), m ? m.codigo : chaveNome(material), quantidade].join('|'), n = (vez.get(marca) || 0) + 1
      vez.set(marca, n)
      const custo = m ? m.custo || 0 : 0
      const linha = {
        id: 'H|' + marca + '|' + n, pedido: '', situacao: ['Entregue', 'Programado', 'Aguardando estoque'].includes(l.situacao) ? l.situacao : data ? 'Entregue' : 'Aguardando estoque', data,
        setor: texto(l.setor, 30), vendedor: texto(l.vendedor), mesa: '', pdv: texto(l.pdv, 30), fantasia: texto(l.fantasia) || (c ? c.fantasia : ''), cliente: c ? c.nome : texto(l.cliente), canal: c ? c.canal : texto(l.canal, 60),
        codigo: m ? m.codigo : '', material: material || m.nome, quantidade, custo, valor: l.valor !== undefined && l.valor !== '' ? centavos(naoNegativo(l.valor, 'valor')) : centavos(quantidade * custo), origem: '',
      }
      const velha = antigas.get(linha.id)
      if (velha) b.alterar('Saidas', velha, linha); else junto.push({ ...linha, criado_em: agora })
      gravadas++
    }
    if (!gravadas) throw falha('Nenhuma linha tem PDV e material.')
    junto.forEach((l) => b.incluir('Saidas', l))
    return { gravadas, novos: junto.length }
  },
}

/* ---------- Google: planilha, sessões e menu ---------- */

function doGet() { return saida_({ ok: true, app: 'estoque-trade', recado: 'O servidor do Estoque Trade está no ar.' }); }
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_e) { return saida_({ ok: false, erro: 'Pedido inválido.' }); }
  if (ESCREVE.indexOf(req.acao) < 0) return saida_(atender(ambiente_(), req));
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return saida_({ ok: false, interno: true, erro: 'Muita gente pedindo ao mesmo tempo. Tente de novo em instantes.' });
  // o ambiente nasce depois da trava, para ler o estoque já com o pedido anterior
  try { const r = atender(ambiente_(), req); SpreadsheetApp.flush(); return saida_(r); } finally { trava.releaseLock(); }
}
function saida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ambiente_() {
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache(), segredo = props.getProperty('SEGREDO');
  if (!segredo) throw new Error('Rode "Preparar planilha" no menu Estoque Trade.');
  return {
    banco: banco_(),
    agora: () => Date.now(),
    hoje: () => Utilities.formatDate(new Date(), 'America/Belem', 'yyyy-MM-dd'),
    assinar: (t) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, segredo, Utilities.Charset.UTF_8)).replace(/=+$/, ''),
    marcaAdmin: () => props.getProperty('SENHA') || '',
    senhaConfere: (s) => resumo_(s) === props.getProperty('SENHA'),
    tentativas: (k) => Number(cache.get('erro:' + k)) || 0,
    errou: (k, seg) => { cache.put('erro:' + k, String((Number(cache.get('erro:' + k)) || 0) + 1), seg); Utilities.sleep(500); },
    registrar: (e) => console.error(e && e.stack ? e.stack : String(e)),
  };
}
/** A senha nunca é guardada: fica só um resumo que não dá para desfazer. */
function resumo_(senha) {
  const sal = PropertiesService.getScriptProperties().getProperty('SEGREDO');
  let r = senha;
  for (let i = 0; i < 300; i++) r = Utilities.base64Encode(Utilities.computeHmacSha256Signature(r, sal, Utilities.Charset.UTF_8));
  return r;
}

/** Lê cada aba uma vez por chamada e grava no fim só o que mudou. */
function banco_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), abas = {};
  const abrir = (nome) => {
    if (abas[nome]) return abas[nome];
    const folha = ss.getSheetByName(nome);
    if (!folha) throw new Error('Falta a aba ' + nome);
    const tipos = ABAS[nome], valores = folha.getDataRange().getValues(), cab = valores[0].map((c) => String(c).trim().toLowerCase());
    Object.keys(tipos).forEach((c) => { if (cab.indexOf(c) < 0) throw new Error('Falta a coluna ' + c + ' na aba ' + nome); });
    const linhas = [], onde = new Map();
    for (let i = 1; i < valores.length; i++) {
      if (valores[i].every((v) => v === '')) continue;
      const o = {};
      cab.forEach((c, j) => { if (c in tipos) o[c] = ler_(valores[i][j], tipos[c]); });
      linhas.push(o); onde.set(o, i + 1);
    }
    return (abas[nome] = { folha, cab, linhas, onde, novas: [], mudadas: new Set(), trocada: false, fim: folha.getLastRow() });
  };
  const formar = (a, nome, o) => a.cab.map((c) => (c in ABAS[nome] ? escrever_(o[c]) : ''));
  return {
    t: (nome) => abrir(nome).linhas,
    incluir: (nome, o) => { const a = abrir(nome); a.linhas.push(o); a.novas.push(o); return o; },
    alterar: (nome, o, muda) => {
      const a = abrir(nome);
      let igual = true;
      Object.keys(muda).forEach((c) => { if (o[c] !== muda[c]) { o[c] = muda[c]; igual = false; } });
      if (!igual && a.onde.has(o)) a.mudadas.add(o);
    },
    trocar: (nome, linhas) => { const a = abrir(nome); a.linhas = linhas; a.trocada = true; },
    gravar: () => {
      Object.keys(abas).forEach((nome) => {
        const a = abas[nome], w = a.cab.length;
        const bloco = (lin, dados) => {
          if (lin + dados.length - 1 > a.folha.getMaxRows()) a.folha.insertRowsAfter(a.folha.getMaxRows(), lin + dados.length - 1 - a.folha.getMaxRows());
          const area = a.folha.getRange(lin, 1, dados.length, w);
          area.setNumberFormats(dados.map(() => a.cab.map((c) => (ABAS[nome][c] === '' ? '@' : 'General')))); area.setValues(dados);
        };
        if (a.trocada) {
          if (a.linhas.length) bloco(2, a.linhas.map((o) => formar(a, nome, o)));
          if (a.fim > a.linhas.length + 1) a.folha.getRange(a.linhas.length + 2, 1, a.fim - a.linhas.length - 1, w).clearContent();
          return;
        }
        a.mudadas.forEach((o) => bloco(a.onde.get(o), [formar(a, nome, o)]));
        if (a.novas.length) bloco(a.fim + 1, a.novas.map((o) => formar(a, nome, o)));
      });
    },
  };
}
function ler_(v, tipo) {
  if (tipo === 'n') return Number(v) || 0;
  if (tipo === 'b') return v === '' ? undefined : v === true || /^(true|verdadeiro|sim|s|1)$/i.test(String(v));
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Belem', 'yyyy-MM-dd');
  // tira o apóstrofo de proteção posto por escrever_
  return String(v).trim().replace(/^'(?=[=+\-@])/, '');
}
/** Texto que começa com = + - @ vira texto mesmo, nunca fórmula. */
function escrever_(v) { return v === undefined || v === null ? '' : typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }

/* ---------- menu na planilha ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Estoque Trade').addItem('1. Preparar planilha', 'prepararPlanilha').addItem('2. Definir senha do administrador', 'definirSenha').addToUi();
}
/** Cria as abas que faltam. Pode rodar de novo: não apaga nada. */
function prepararPlanilha() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO')) props.setProperty('SEGREDO', Utilities.getUuid() + Utilities.getUuid());
  Object.keys(ABAS).forEach((nome) => {
    const cols = Object.keys(ABAS[nome]);
    let f = ss.getSheetByName(nome);
    if (!f) {
      f = ss.insertSheet(nome);
      f.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff');
      f.setFrozenRows(1);
      cols.forEach((c, i) => { if (ABAS[nome][c] === '') f.getRange(2, i + 1, f.getMaxRows() - 1, 1).setNumberFormat('@'); });
      return;
    }
    const cab = f.getRange(1, 1, 1, Math.max(1, f.getLastColumn())).getValues()[0].map((c) => String(c).trim().toLowerCase());
    cols.filter((c) => cab.indexOf(c) < 0).forEach((c, i) => f.getRange(1, cab.length + 1 + i).setValue(c).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff'));
  });
  const fotos = ss.getSheetByName('Fotos'); if (fotos) fotos.hideSheet();
  ss.toast('Abas prontas. Agora defina a senha do administrador.', 'Estoque Trade');
}
function definirSenha() {
  const ui = SpreadsheetApp.getUi();
  if (!PropertiesService.getScriptProperties().getProperty('SEGREDO')) prepararPlanilha();
  const r = ui.prompt('Senha do administrador', 'Digite a senha (pelo menos 8 caracteres):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const s = r.getResponseText();
  if (s.length < 8) return ui.alert('A senha precisa de pelo menos 8 caracteres.');
  PropertiesService.getScriptProperties().setProperty('SENHA', resumo_(s));
  ui.alert('Senha salva. Quem estava dentro como administrador precisa entrar de novo.');
}
